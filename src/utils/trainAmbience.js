const DEFAULT_SAMPLE_RATE = 24000;
const LOOP_SECONDS = 6;

const createTrainLoopBuffer = (context) => {
    const sampleRate = Math.min(context.sampleRate || DEFAULT_SAMPLE_RATE, DEFAULT_SAMPLE_RATE);
    const frameCount = Math.floor(sampleRate * LOOP_SECONDS);
    const buffer = context.createBuffer(1, frameCount, sampleRate);
    const samples = buffer.getChannelData(0);

    for (let index = 0; index < frameCount; index += 1) {
        const time = index / sampleRate;
        const railPhase = (time % 0.75) / 0.75;
        const railJoint = Math.exp(-railPhase * 13)
            * Math.sin(Math.PI * 12 * railPhase);
        const slowBody = Math.sin(Math.PI * 2 * 31 * time) * 0.5
            + Math.sin(Math.PI * 2 * 47 * time + 0.7) * 0.24;
        const tunnelAir = Math.sin(Math.PI * 2 * 83 * time + 1.3) * 0.08;
        const suspension = 0.9 + (Math.sin(Math.PI * time) * 0.1);

        samples[index] = (slowBody + tunnelAir + (railJoint * 0.18))
            * suspension
            * 0.42;
    }

    return buffer;
};

const holdCurrentGain = (gainParam, now) => {
    if (typeof gainParam.cancelAndHoldAtTime === 'function') {
        gainParam.cancelAndHoldAtTime(now);
        return;
    }

    const currentValue = gainParam.value;
    gainParam.cancelScheduledValues(now);
    gainParam.setValueAtTime(currentValue, now);
};

export const createTrainAmbience = ({ AudioContextClass } = {}) => {
    const ContextClass = AudioContextClass
        ?? globalThis.AudioContext
        ?? globalThis.webkitAudioContext;

    if (!ContextClass) return null;

    const context = new ContextClass();
    const source = context.createBufferSource();
    const lowPass = context.createBiquadFilter();
    const gain = context.createGain();
    let started = false;
    let disposed = false;

    source.buffer = createTrainLoopBuffer(context);
    source.loop = true;
    lowPass.type = 'lowpass';
    lowPass.frequency.value = 720;
    lowPass.Q.value = 0.7;
    gain.gain.value = 0;

    source.connect(lowPass);
    lowPass.connect(gain);
    gain.connect(context.destination);

    return {
        async resume() {
            if (disposed) return;
            if (context.state === 'suspended') await context.resume();
            if (!started) {
                source.start();
                started = true;
            }
        },
        fadeTo(targetGain, durationSeconds) {
            if (disposed) return;
            const now = context.currentTime;
            const safeTarget = Math.max(0, Math.min(1, targetGain));
            const safeDuration = Math.max(0.01, durationSeconds);

            holdCurrentGain(gain.gain, now);
            gain.gain.linearRampToValueAtTime(safeTarget, now + safeDuration);
        },
        dispose() {
            if (disposed) return;
            disposed = true;
            if (started) source.stop();
            source.disconnect();
            lowPass.disconnect();
            gain.disconnect();
            context.close?.();
        }
    };
};
