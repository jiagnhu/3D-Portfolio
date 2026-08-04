import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const readSource = (relativePath) => readFile(path.join(projectRoot, relativePath), 'utf8');

const flow = await import('../src/config/stationEntrySceneConfig.js');
const appSource = await readSource('src/App.jsx');
const experienceSource = await readSource('src/components/canvas/Experience.jsx');
const entrySource = await readSource('src/components/canvas/entrance/StationEntry.jsx');
const overlaySource = await readSource('src/components/dom/StationEntryOverlay.jsx');
const prototypeSource = await readSource(
    'src/design/station-entry-lineart-prototype/LineArtStationPrototype.jsx'
);

test('normalizes and caps wheel packets before applying the approved sensitivity', () => {
    assert.equal(typeof flow.normalizeLineArtWheelDelta, 'function');
    assert.equal(typeof flow.getLineArtWheelProgress, 'function');
    assert.ok(Math.abs(flow.getLineArtWheelProgress(0, 10) - 0.0072) < 1e-12);
    assert.equal(flow.normalizeLineArtWheelDelta(1000, 0), 120);
    assert.equal(flow.normalizeLineArtWheelDelta(-1000, 0), -120);
    assert.equal(flow.normalizeLineArtWheelDelta(3, 1), 48);
    assert.equal(flow.normalizeLineArtWheelDelta(1, 2, 900), 120);
    assert.ok(Math.abs(flow.getLineArtWheelProgress(0.5, -1000) - 0.4136) < 1e-12);
    assert.ok(Math.abs(flow.getLineArtWheelProgress(0.99, 1000) - 1) < 1e-12);
});

test('formal entry preserves prototype keyboard and touch progression in both directions', () => {
    assert.equal(typeof flow.getLineArtKeyProgress, 'function');
    assert.equal(flow.getLineArtKeyProgress(0, 'ArrowDown'), 0.1);
    assert.equal(flow.getLineArtKeyProgress(0, 'Enter'), 0.2);
    assert.equal(flow.getLineArtKeyProgress(0.5, 'ArrowUp'), 0.4);
    assert.equal(flow.getLineArtKeyProgress(0.5, 'Home'), 0);
    assert.equal(flow.getLineArtKeyProgress(0.5, 'End'), 1);

    assert.equal(typeof flow.getLineArtTouchProgress, 'function');
    assert.ok(Math.abs(flow.getLineArtTouchProgress(0, 300, 290) - 0.024) < 1e-12);
    assert.ok(Math.abs(flow.getLineArtTouchProgress(0.5, 290, 300) - 0.476) < 1e-12);
});

test('formal entry keeps scroll progress in a shared ref instead of rerendering the Canvas per wheel packet', () => {
    assert.match(appSource, /stationEntryProgressRef\s*=\s*useRef\(0\)/);
    assert.match(experienceSource, /stationEntryProgressRef/);
    assert.match(entrySource, /progressRef=\{progressRef\}/);
    assert.match(overlaySource, /progressRef\.current\s*=/);
    assert.match(overlaySource, /event\.deltaMode/);
    assert.doesNotMatch(appSource, /setStationEntryProgress/);
    assert.doesNotMatch(overlaySource, /onProgressChange/);
    assert.doesNotMatch(overlaySource, /setProgress/);
    assert.doesNotMatch(overlaySource, /requestBoarding/);
});

test('station phase labels update outside the Canvas-owning App subtree', () => {
    assert.match(appSource, /stationScenePhaseSinkRef\s*=\s*useRef\(null\)/);
    assert.match(appSource, /onStationPhaseChange=\{handleStationPhaseChange\}/);
    assert.doesNotMatch(appSource, /setStationScenePhase/);
    assert.doesNotMatch(appSource, /setStationInteractionStarted/);
    assert.match(
        overlaySource,
        /const \[scenePhase, setScenePhase\] = useState\(LINE_ART_PHASES\.STATION\)/
    );
    assert.match(overlaySource, /phaseSinkRef\.current\s*=\s*setScenePhase/);
    assert.doesNotMatch(overlaySource, /onInteractionStart/);
});

test('prototype and formal overlay both consume the shared input mapping', () => {
    assert.match(prototypeSource, /getLineArtWheelProgress/);
    assert.match(prototypeSource, /getLineArtKeyProgress/);
    assert.match(prototypeSource, /getLineArtTouchProgress/);
    assert.match(overlaySource, /getLineArtWheelProgress/);
    assert.match(overlaySource, /getLineArtKeyProgress/);
    assert.match(overlaySource, /getLineArtTouchProgress/);
});
