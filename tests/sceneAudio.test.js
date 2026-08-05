import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

let sceneAudio = {};
let trainAmbience = {};

try {
    sceneAudio = await import('../src/utils/sceneAudio.js');
    trainAmbience = await import('../src/utils/trainAmbience.js');
} catch {
    // RED phase: the scene-aware train ambience controller does not exist yet.
}

test('plays train ambience only in the entered train scene', () => {
    const target = sceneAudio.getTrainAmbienceTargetGain;

    assert.equal(typeof target, 'function');
    assert.equal(target?.({ mode: 'station', enabled: true, muted: false, volume: 0.5 }), 0);
    assert.equal(target?.({ mode: 'gallery', enabled: true, muted: false, volume: 0.5 }), 0);
    assert.equal(target?.({ mode: 'studio', enabled: true, muted: false, volume: 0.5 }), 0);
    assert.equal(target?.({ mode: 'about', enabled: true, muted: false, volume: 0.5 }), 0);
    assert.equal(target?.({ mode: 'contact', enabled: true, muted: false, volume: 0.5 }), 0);
    assert.equal(target?.({ mode: 'train', enabled: false, muted: false, volume: 0.5 }), 0);
    assert.equal(target?.({ mode: 'train', enabled: true, muted: true, volume: 0.5 }), 0);
    assert.equal(
        target?.({ mode: 'train', enabled: true, muted: false, volume: 0.5 }),
        sceneAudio.TRAIN_AMBIENCE_BASE_VOLUME * 0.5
    );
});

test('starts one seamless Web Audio loop and cancels prior gain ramps', async () => {
    class FakeAudioParam {
        constructor(value = 0) {
            this.value = value;
            this.holds = [];
            this.ramps = [];
        }

        cancelAndHoldAtTime(time) {
            this.holds.push(time);
        }

        linearRampToValueAtTime(value, time) {
            this.value = value;
            this.ramps.push([value, time]);
        }
    }

    class FakeNode {
        connect() { return this; }
        disconnect() { }
    }

    class FakeAudioContext {
        static latest = null;

        constructor() {
            FakeAudioContext.latest = this;
            this.sampleRate = 8000;
            this.currentTime = 2;
            this.state = 'suspended';
            this.destination = {};
            this.source = Object.assign(new FakeNode(), {
                startCount: 0,
                stopCount: 0,
                start() { this.startCount += 1; },
                stop() { this.stopCount += 1; }
            });
            this.filter = Object.assign(new FakeNode(), {
                frequency: { value: 0 },
                Q: { value: 0 }
            });
            this.gain = Object.assign(new FakeNode(), {
                gain: new FakeAudioParam(0)
            });
        }

        createBuffer(_channels, length) {
            const samples = new Float32Array(length);
            return { getChannelData: () => samples };
        }

        createBufferSource() { return this.source; }
        createBiquadFilter() { return this.filter; }
        createGain() { return this.gain; }
        async resume() { this.state = 'running'; }
        close() { this.closed = true; }
    }

    const engine = trainAmbience.createTrainAmbience?.({
        AudioContextClass: FakeAudioContext
    });
    await engine?.resume();
    await engine?.resume();
    engine?.fadeTo(0.08, 0.45);
    engine?.fadeTo(0, 0.45);

    assert.equal(FakeAudioContext.latest.source.loop, true);
    assert.equal(FakeAudioContext.latest.source.startCount, 1);
    assert.deepEqual(FakeAudioContext.latest.gain.gain.holds, [2, 2]);
    assert.deepEqual(FakeAudioContext.latest.gain.gain.ramps, [
        [0.08, 2.45],
        [0, 2.45]
    ]);

    engine?.dispose();
    assert.equal(FakeAudioContext.latest.source.stopCount, 1);
    assert.equal(FakeAudioContext.latest.closed, true);
});

test('fades the train before a side room becomes visible and restores it after return', () => {
    const resolveMode = sceneAudio.getJourneySceneAudioMode;

    assert.equal(typeof resolveMode, 'function');
    assert.equal(resolveMode?.({
        hasEntered: false,
        sceneMode: 'train',
        journeyPhase: 'riding'
    }), 'station');
    assert.equal(resolveMode?.({
        hasEntered: true,
        sceneMode: 'train',
        journeyPhase: 'riding'
    }), 'train');
    assert.equal(resolveMode?.({
        hasEntered: true,
        sceneMode: 'train',
        journeyPhase: 'arriving'
    }), 'station');
    assert.equal(resolveMode?.({
        hasEntered: true,
        sceneMode: 'gallery',
        journeyPhase: 'destination'
    }), 'gallery');
    assert.equal(resolveMode?.({
        hasEntered: true,
        sceneMode: 'gallery',
        journeyPhase: 'returning'
    }), 'gallery');
    assert.equal(resolveMode?.({
        hasEntered: true,
        sceneMode: 'train',
        journeyPhase: 'departing'
    }), 'train');
});

test('reuses one train ambience engine and ignores stale async fades', async () => {
    const calls = [];
    let resolveResume;
    let createCount = 0;
    const resumePromise = new Promise((resolve) => { resolveResume = resolve; });
    const engine = {
        resume: () => resumePromise,
        fadeTo: (gain, duration) => calls.push(['fade', gain, duration]),
        dispose: () => calls.push(['dispose'])
    };
    const controller = sceneAudio.createSceneAudioController?.({
        createTrainAmbience: () => {
            createCount += 1;
            return engine;
        }
    });

    controller?.setMode('train');
    const enablePromise = controller?.enable();
    controller?.setMode('gallery');
    resolveResume?.();
    await enablePromise;
    await Promise.resolve();

    assert.equal(createCount, 1);
    assert.deepEqual(calls, [['fade', 0, sceneAudio.SCENE_AUDIO_FADE_SECONDS]]);

    controller?.setMode('train');
    await Promise.resolve();
    await Promise.resolve();
    assert.equal(createCount, 1);

    controller?.dispose();
    assert.equal(calls.at(-1)?.[0], 'dispose');
});

test('connects Experience scene mode to the shared audio provider', async () => {
    const experienceSource = await readFile(
        new URL('../src/components/canvas/Experience.jsx', import.meta.url),
        'utf8'
    );
    const providerSource = await readFile(
        new URL('../src/context/AudioManager.jsx', import.meta.url),
        'utf8'
    );

    assert.match(experienceSource, /getJourneySceneAudioMode/);
    assert.match(experienceSource, /setSceneAudioMode\(sceneAudioMode\)/);
    assert.match(providerSource, /trainAmbienceControllerRef\s*=\s*useRef/);
    assert.match(providerSource, /setSceneAudioMode/);
});

test('stops the legacy landing-page music after boarding so room ambience is not mixed with the wrong track', async () => {
    const experienceSource = await readFile(
        new URL('../src/components/canvas/Experience.jsx', import.meta.url),
        'utf8'
    );
    const studioSource = await readFile(
        new URL('../src/components/canvas/rooms/Studio/StudioRoom.jsx', import.meta.url),
        'utf8'
    );

    assert.match(experienceSource, /pauseBackgroundMusic/);
    assert.match(
        experienceSource,
        /if \(hasEntered\) \{\s*pauseBackgroundMusic\(\);\s*\}/
    );
    assert.match(studioSource, /url="\/sounds\/szummonitorow\.mp3"/);
});
