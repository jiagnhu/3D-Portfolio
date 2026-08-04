import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const readOptional = async (relativePath) => {
    try {
        return await readFile(path.join(projectRoot, relativePath), 'utf8');
    } catch {
        return '';
    }
};

const appSource = await readOptional('src/App.jsx');
const experienceSource = await readOptional('src/components/canvas/Experience.jsx');
const entrySource = await readOptional('src/components/canvas/entrance/StationEntry.jsx');
const overlaySource = await readOptional('src/components/dom/StationEntryOverlay.jsx');
const approvedSceneSource = await readOptional(
    'src/components/canvas/entrance/LineArtStationScene.jsx'
);
const approvedMaterialSource = await readOptional(
    'src/components/canvas/entrance/lineArtMaterials.js'
);
const approvedConfigSource = await readOptional('src/config/stationEntrySceneConfig.js');
const prototypeSource = await readOptional(
    'src/design/station-entry-lineart-prototype/LineArtStationPrototype.jsx'
);

let entryConfig = {};
try {
    entryConfig = await import('../src/config/stationEntryConfig.js');
} catch {
    // RED phase: formal station entry integration does not exist yet.
}

test('station entry is enabled by default and has an explicit legacy rollback switch', () => {
    assert.equal(typeof entryConfig.isStationEntryEnabled, 'function');
    assert.equal(entryConfig.isStationEntryEnabled(undefined), true);
    assert.equal(entryConfig.isStationEntryEnabled('true'), true);
    assert.equal(entryConfig.isStationEntryEnabled('false'), false);
});

test('formal entry reuses the promoted line-art scene without creating another Canvas', () => {
    assert.match(entrySource, /LineArtStationScene/);
    assert.doesNotMatch(entrySource, /CinematicStationScene|getCinematicQuality/);
    assert.doesNotMatch(entrySource, /<Canvas|createRoot/);
    assert.doesNotMatch(overlaySource, /<Canvas|createRoot/);
});

test('promotes the approved scene, materials and motion config out of prototype code', () => {
    assert.match(approvedSceneSource, /const LineArtStationScene/);
    assert.match(approvedMaterialSource, /createLineArtMaterials/);
    assert.match(approvedConfigSource, /STATION_ENTRY_LAYOUT/);
    assert.match(approvedConfigSource, /STATION_ENTRY_MOTION/);
    assert.match(prototypeSource, /components\/canvas\/entrance\/LineArtStationScene/);
    assert.match(prototypeSource, /config\/stationEntrySceneConfig/);
});

test('Experience preserves the legacy entrance behind the rollback branch', () => {
    assert.match(experienceSource, /STATION_ENTRY_ENABLED/);
    assert.match(experienceSource, /<StationEntry/);
    assert.match(experienceSource, /<EntranceDoors/);
    assert.match(experienceSource, /<EmptyCorridor/);
    assert.match(experienceSource, /<SignSystem/);
});

test('corridor is GPU-warmed behind the preloader before staying hidden until handoff', () => {
    assert.match(experienceSource, /routeWarmupComplete/);
    assert.match(experienceSource, /routeHandoffActive/);
    assert.match(experienceSource, /onWarmupComplete=\{handleRouteWarmupComplete\}/);
    assert.match(
        experienceSource,
        /visible=\{[\s\S]{0,180}!routeWarmupComplete[\s\S]{0,100}routeHandoffActive[\s\S]{0,20}\}/
    );
    assert.match(
        experienceSource,
        /setTimeout\([\s\S]{0,80}setRouteHandoffActive\(true\)[\s\S]{0,30}320/
    );
    assert.match(experienceSource, /camera\.position\.set\(0, 0\.2, 8\)/);
    assert.match(experienceSource, /markEntered\(\)/);
});

test('App coordinates the station overlay before revealing the existing navigation', () => {
    assert.match(appSource, /StationEntryOverlay/);
    assert.match(appSource, /STATION_ENTRY_PHASES\.PLATFORM/);
    assert.match(appSource, /const EntryAwareInterface/);
    assert.match(appSource, /const \{ hasEntered \} = useScene\(\)/);
    assert.match(appSource, /STATION_ENTRY_ENABLED && !hasEntered/);
    assert.doesNotMatch(appSource, /entryPhase === STATION_ENTRY_PHASES\.COMPLETE/);
    assert.doesNotMatch(appSource, /onEntryCommitted/);
    assert.doesNotMatch(experienceSource, /onEntryCommitted/);
});

test('station overlay supports button, keyboard, wheel and touch boarding paths', () => {
    assert.match(overlaySource, /supportedKeys/);
    assert.match(overlaySource, /handleWheel/);
    assert.match(overlaySource, /handleTouchMove/);
    assert.match(overlaySource, /updateTargetProgress/);
    assert.match(overlaySource, /progressRef\.current/);
    assert.match(overlaySource, /data-phase=\{phase\}/);
    assert.match(overlaySource, /data-scene-phase=\{scenePhase\}/);
});

test('station camera stops writing frames before the corridor handoff reset', () => {
    assert.match(approvedSceneSource, /cameraActive = true/);
    assert.match(approvedSceneSource, /<LineArtCameraFlow[\s\S]*?active=\{cameraActive\}/);
    assert.match(
        entrySource,
        /cameraActive=\{phase !== STATION_ENTRY_PHASES\.HANDOFF\}/
    );
});

test('keeps the station mounted but hidden during route takeover to avoid disposal jank', () => {
    assert.match(
        experienceSource,
        /<group visible=\{!hasEntered\}>[\s\S]{0,260}<StationEntry/
    );
    assert.match(
        experienceSource,
        /phase=\{hasEntered \? STATION_ENTRY_PHASES\.HANDOFF : stationEntryPhase\}/
    );
    assert.doesNotMatch(experienceSource, /\{!hasEntered && STATION_ENTRY_ENABLED && \(/);
});

test('completes the real line-art boarding path before requesting the handoff', () => {
    assert.match(entrySource, /progressRef=\{progressRef\}/);
    assert.match(entrySource, /onJourneyComplete=\{onCameraComplete\}/);
    assert.match(approvedSceneSource, /getLineArtCameraPose/);
    assert.match(approvedSceneSource, /getLineArtDoorOpen/);
    assert.match(approvedSceneSource, /onJourneyComplete/);
    assert.match(approvedSceneSource, /onPhaseChange/);
});
