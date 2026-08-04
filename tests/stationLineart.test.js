import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const designRoot = path.join(projectRoot, 'src/design/station-entry-lineart-prototype');
const entranceRoot = path.join(projectRoot, 'src/components/canvas/entrance');

const readOptional = async (filePath) => {
    try {
        return await readFile(filePath, 'utf8');
    } catch {
        return '';
    }
};

const html = await readOptional(path.join(projectRoot, 'station-entry-lineart-prototype.html'));
const sceneSource = await readOptional(path.join(entranceRoot, 'LineArtStationScene.jsx'));
const uiSource = await readOptional(path.join(designRoot, 'LineArtStationPrototype.jsx'));
const materialSource = await readOptional(path.join(entranceRoot, 'lineArtMaterials.js'));
const floorSource = await readOptional(
    path.join(projectRoot, 'src/components/canvas/train/LineArtCarriageFloor.jsx')
);
const flowSource = await readOptional(path.join(projectRoot, 'src/config/stationEntrySceneConfig.js'));
const appSource = await readOptional(path.join(projectRoot, 'src/App.jsx'));

let flowModule = {};
let seoModule = {};
try {
    flowModule = await import('../src/config/stationEntrySceneConfig.js');
} catch {
    // RED phase: the independent line-art prototype does not exist yet.
}
try {
    seoModule = await import('../seo-plugin.js');
} catch {
    // RED phase: the SEO plugin does not expose its page boundary yet.
}

test('provides a new isolated line-art station page without replacing the formal entry', () => {
    assert.match(html, /station-entry-lineart-prototype\/main\.jsx/);
    assert.doesNotMatch(appSource, /station-entry-lineart-prototype/);
});

test('models the station and carriage with primitive geometry and reusable line systems', () => {
    assert.match(sceneSource, /<boxGeometry/);
    assert.match(sceneSource, /<planeGeometry/);
    assert.match(sceneSource, /<cylinderGeometry/);
    assert.match(sceneSource, /<tubeGeometry/);
    assert.match(sceneSource, /<instancedMesh/);
    assert.match(sceneSource, /<Edges/);
    assert.match(sceneSource, /<lineSegments/);
    assert.doesNotMatch(sceneSource, /useGLTF|\.glb|\.gltf/i);
});

test('uses a monochrome paper-and-ink material system without cinematic postprocessing', () => {
    assert.match(materialSource, /PAPER_WHITE/);
    assert.match(materialSource, /INK_BLACK/);
    assert.match(materialSource, /CanvasTexture/);
    assert.match(materialSource, /hatchTexture/);
    assert.doesNotMatch(sceneSource, /Bloom|EffectComposer|chromatic|vignette/i);
});

test('maps normalized travel progress to the five approved scene stages', () => {
    assert.equal(typeof flowModule.getLineArtPhase, 'function');
    assert.equal(flowModule.getLineArtPhase(0), 'station');
    assert.equal(flowModule.getLineArtPhase(0.3), 'approach');
    assert.equal(flowModule.getLineArtPhase(0.55), 'door');
    assert.equal(flowModule.getLineArtPhase(0.76), 'boarding');
    assert.equal(flowModule.getLineArtPhase(1), 'interior');
});

test('clamps scroll progress before selecting a scene stage', () => {
    assert.equal(typeof flowModule.clampLineArtProgress, 'function');
    assert.equal(flowModule.clampLineArtProgress(-1), 0);
    assert.equal(flowModule.clampLineArtProgress(2), 1);
});

test('keeps station, train, door and carriage interior as explicit scene systems', () => {
    [
        'LineArtPlatform',
        'LineArtVault',
        'LineArtTrain',
        'LineArtTrainDoor',
        'LineArtCarriageInterior',
        'LineArtCameraFlow'
    ].forEach((componentName) => {
        assert.match(sceneSource, new RegExp(componentName));
    });
});

test('supports wheel, keyboard and touch progression with a minimal editorial overlay', () => {
    assert.match(uiSource, /onWheel/);
    assert.match(uiSource, /onKeyDown/);
    assert.match(uiSource, /onTouchStart/);
    assert.match(uiSource, /data-scene-phase/);
    assert.match(uiSource, /THE TERMINAL/);
    assert.doesNotMatch(uiSource, /QUALITY|Bloom|SOUND\s+ON/);
});

test('keeps original author SEO out of isolated prototype pages', () => {
    assert.equal(typeof seoModule.shouldTransformSeoHtml, 'function');
    assert.equal(seoModule.shouldTransformSeoHtml('<div id="root"></div>'), true);
    assert.equal(
        seoModule.shouldTransformSeoHtml('<div id="station-entry-lineart-prototype"></div>'),
        false
    );
});

test('keeps boarding camera translation and yaw changes below comfort limits', () => {
    assert.equal(typeof flowModule.getLineArtCameraPose, 'function');

    let previousPose = flowModule.getLineArtCameraPose(0.44);
    let previousYaw = Math.atan2(
        previousPose.lookAt[0] - previousPose.position[0],
        -(previousPose.lookAt[2] - previousPose.position[2])
    );

    for (let progress = 0.46; progress <= 1; progress += 0.02) {
        const pose = flowModule.getLineArtCameraPose(progress);
        const yaw = Math.atan2(
            pose.lookAt[0] - pose.position[0],
            -(pose.lookAt[2] - pose.position[2])
        );
        const distance = Math.hypot(
            pose.position[0] - previousPose.position[0],
            pose.position[1] - previousPose.position[1],
            pose.position[2] - previousPose.position[2]
        );
        const yawDelta = Math.abs(Math.atan2(
            Math.sin(yaw - previousYaw),
            Math.cos(yaw - previousYaw)
        ));

        assert.ok(distance <= 1.7, `camera step ${distance} is too large at ${progress}`);
        assert.ok(
            yawDelta <= (8 * Math.PI / 180),
            `camera yaw changed ${(yawDelta * 180) / Math.PI}° at ${progress}`
        );

        previousPose = pose;
        previousYaw = yaw;
    }
});

test('moves through the side door before turning into the longitudinal aisle', () => {
    const outside = flowModule.getLineArtCameraPose(0.6);
    const threshold = flowModule.getLineArtCameraPose(0.72);
    const inside = flowModule.getLineArtCameraPose(0.75);
    const turning = flowModule.getLineArtCameraPose(0.86);
    const aisle = flowModule.getLineArtCameraPose(1);
    const yaw = (pose) => Math.atan2(
        pose.lookAt[0] - pose.position[0],
        -(pose.lookAt[2] - pose.position[2])
    );

    assert.ok(outside.position[0] < 0.68);
    assert.ok(Math.abs(outside.position[2] - 3.5) < 0.12);
    assert.ok(yaw(outside) > (85 * Math.PI / 180));

    assert.ok(threshold.position[0] > 0.68);
    assert.ok(Math.abs(threshold.position[2] - 3.5) < 0.12);
    assert.ok(yaw(threshold) > (80 * Math.PI / 180));

    assert.ok(inside.position[0] > 1.2);
    assert.ok(yaw(inside) > (70 * Math.PI / 180));
    assert.ok(yaw(turning) > (30 * Math.PI / 180));
    assert.ok(yaw(turning) < (60 * Math.PI / 180));

    assert.ok(Math.abs(aisle.position[0] - 4) < 0.001);
    assert.ok(Math.abs(aisle.lookAt[0] - 4) < 0.001);
    assert.ok(aisle.lookAt[2] < aisle.position[2]);
});

test('uses continuous curves and opens the side door before the camera reaches it', () => {
    assert.match(flowSource, /CatmullRomCurve3/);
    assert.equal(typeof flowModule.getLineArtDoorOpen, 'function');
    assert.equal(flowModule.getLineArtDoorOpen(0.24), 0);
    assert.equal(flowModule.getLineArtDoorOpen(0.48), 1);
    assert.ok(flowModule.getLineArtCameraPose(0.48).position[0] < -2.5);
});

test('cuts a real side doorway and connects it to a visible entry vestibule', () => {
    assert.match(flowSource, /SIDE_DOOR_Z: 3\.5/);
    assert.match(sceneSource, /SIDE_DOOR_Z/);
    assert.match(sceneSource, /const LineArtSideDoorShell/);
    assert.match(sceneSource, /const LineArtSideEntryVestibule/);
    assert.match(sceneSource, /<LineArtSideEntryVestibule materials=\{materials\}/);
    assert.match(sceneSource, /<LineArtTrainDoor[\s\S]{0,120}progressRef=\{progressRef\}/);
    assert.match(sceneSource, /getLineArtDoorOpen\(progressRef\?\.current \?\? progress\)/);
    assert.doesNotMatch(
        sceneSource,
        /args=\{\[0\.16, 3\.12, TRAIN_LENGTH\]\}[\s\S]{0,120}position=\{\[TRAIN_SIDE_X/
    );
    assert.doesNotMatch(sceneSource, /args=\{\[0\.035, 0\.035, 76\]\}/);
});

test('rotates all clock hands from a group fixed at the clock center', () => {
    assert.match(sceneSource, /ref=\{hourHandRef\}/);
    assert.match(sceneSource, /ref=\{minuteHandRef\}/);
    assert.match(sceneSource, /<group ref=\{secondHandRef\}/);
    assert.doesNotMatch(sceneSource, /<mesh ref=\{secondHandRef\}/);
    assert.doesNotMatch(materialSource, /context\.moveTo\(0, (?:14|18)\)/);
});

test('keeps every station pendant shade horizontal with its bulb below the opening', () => {
    assert.match(sceneSource, /const StationPendantLamp/);
    assert.match(
        sceneSource,
        /<cylinderGeometry args=\{\[0\.18, 0\.42, 0\.2, 18, 1, true\]\}/
    );
    assert.doesNotMatch(
        sceneSource,
        /<mesh rotation=\{\[Math\.PI \/ 2, 0, 0\]\}>\s*<cylinderGeometry args=\{\[0\.18, 0\.42/
    );
    assert.match(sceneSource, /<sphereGeometry args=\{\[0\.09, 16, 12\]\}/);
    assert.match(sceneSource, /LAMP_Z\.map[\s\S]*<StationPendantLamp/);
});

test('groups complete benches along the left wall with one shared longitudinal rotation', () => {
    assert.match(flowSource, /BENCH_Z: Object\.freeze\(\[-6, -28, -50\]\)/);
    assert.match(sceneSource, /const StationBench/);
    assert.match(
        sceneSource,
        /<group position=\{position\} rotation=\{\[0, -Math\.PI \/ 2, 0\]\}>/
    );
    assert.match(sceneSource, /args=\{\[2\.8, 0\.14, 0\.72\]\}/);
    assert.match(sceneSource, /args=\{\[2\.75, 0\.9, 0\.12\]\}/);
    assert.match(sceneSource, /bench-arm-/);
    assert.match(sceneSource, /bench-leg-/);
    assert.match(sceneSource, /BENCH_Z\.map[\s\S]*<StationBench/);
    assert.match(sceneSource, /position=\{\[-9\.4, FLOOR_Y \+ 0\.01, z\]\}/);
    assert.doesNotMatch(sceneSource, /<group position=\{\[-7\.35, -0\.86, -1\.5\]\}>/);
});

test('places rails in a recessed track bed and keeps the wheel tangent below platform level', () => {
    const layout = flowModule.STATION_ENTRY_LAYOUT;
    const railTop = layout.RAIL_Y + (layout.RAIL_HEIGHT / 2);
    const wheelBottom = layout.TRAIN_WHEEL_Y - layout.TRAIN_WHEEL_RADIUS;

    assert.ok(layout.FLOOR_Y - railTop >= 0.3);
    assert.ok(layout.FLOOR_Y - layout.SLEEPER_Y >= 0.45);
    assert.ok(Math.abs(wheelBottom - railTop) < 0.001);
    assert.match(sceneSource, /platform-edge-fascia/);
    assert.match(sceneSource, /TRACK_BED_Y/);
});

test('covers the upper wheel arcs with a side sill and wheel skirts', () => {
    assert.match(sceneSource, /const LineArtTrainUnderframe/);
    assert.match(sceneSource, /train-side-sill/);
    assert.match(sceneSource, /train-wheel-skirt-/);
    assert.match(sceneSource, /<LineArtTrainUnderframe materials=\{materials\}/);
});

test('removes the near-train traffic-light style signal from station fixtures', () => {
    assert.doesNotMatch(sceneSource, /signal-/);
    assert.doesNotMatch(sceneSource, /\[1\.5, 1\.2, 0\.9\]\.map/);
});

test('removes the suspended TRACK sign geometry and its dedicated texture', () => {
    assert.doesNotMatch(materialSource, /trackSignTexture/);
    assert.doesNotMatch(materialSource, /title:\s*'TRACK'/);
    assert.doesNotMatch(sceneSource, /materials\.trackSignTexture/);
    assert.doesNotMatch(sceneSource, /position=\{\[-0\.55, 2\.05, -17\]\}/);
});

test('uses protruding domed train lamps instead of flat circle geometry', () => {
    assert.match(sceneSource, /const LineArtTrainHeadlight/);
    assert.match(sceneSource, /<sphereGeometry args=\{\[0\.2, 24, 16\]\}/);
    assert.match(sceneSource, /<cylinderGeometry args=\{\[0\.25, 0\.25, 0\.12, 24\]\}/);
    assert.doesNotMatch(sceneSource, /<circleGeometry args=\{\[0\.16, 24\]\}/);
});

test('builds the train roof as a shallow upper half-cylinder with a visible sill', () => {
    assert.match(sceneSource, /const LineArtTrainRoof/);
    assert.match(sceneSource, /scale=\{\[1, 1, 0\.28\]\}/);
    assert.match(
        sceneSource,
        /cylinderGeometry args=\{\[3\.27, 3\.27, TRAIN_LENGTH, 32, 1, false, Math\.PI \/ 2, Math\.PI\]\}/
    );
    assert.match(sceneSource, /train-roof-sill/);
});

test('renders clearly staggered brick courses and deterministic wall wear', () => {
    assert.match(sceneSource, /rowIndex % 2/);
    assert.match(sceneSource, /const BrickWearField/);
    assert.match(sceneSource, /<BrickWearField \/>/);
    assert.match(sceneSource, /opacity=\{0\.48\}/);
});

test('keeps station mouse parallax inside the approved comfort envelope', () => {
    const parallax = flowModule.STATION_ENTRY_PARALLAX;

    assert.ok(parallax);
    assert.ok(parallax.HORIZONTAL_DEGREES >= 1.5);
    assert.ok(parallax.HORIZONTAL_DEGREES <= 2.5);
    assert.ok(parallax.VERTICAL_DEGREES >= 0.8);
    assert.ok(parallax.VERTICAL_DEGREES <= 1.5);
    assert.ok(parallax.POSITION_X > 0 && parallax.POSITION_X <= 0.08);
    assert.ok(parallax.POSITION_Y > 0 && parallax.POSITION_Y <= 0.04);
    assert.ok(parallax.DAMPING >= 4);
});

test('normalizes mouse coordinates to a clamped line-art parallax target', () => {
    assert.equal(typeof flowModule.getLineArtPointerTarget, 'function');
    assert.deepEqual(flowModule.getLineArtPointerTarget(500, 250, 1000, 500), { x: 0, y: 0 });
    assert.deepEqual(flowModule.getLineArtPointerTarget(0, 0, 1000, 500), { x: -1, y: 1 });
    assert.deepEqual(flowModule.getLineArtPointerTarget(1000, 500, 1000, 500), { x: 1, y: -1 });
    assert.deepEqual(flowModule.getLineArtPointerTarget(1400, -100, 1000, 500), { x: 1, y: 1 });
    assert.deepEqual(flowModule.getLineArtPointerTarget(10, 20, 0, 0), { x: 0, y: 0 });
});

test('fades mouse parallax out before the camera crosses the train doorway', () => {
    assert.equal(typeof flowModule.getLineArtParallaxWeight, 'function');
    const parallax = flowModule.STATION_ENTRY_PARALLAX;

    assert.equal(flowModule.getLineArtParallaxWeight(0), 1);
    assert.equal(flowModule.getLineArtParallaxWeight(parallax.FADE_START), 1);
    assert.ok(flowModule.getLineArtParallaxWeight(0.3) < 1);
    assert.equal(flowModule.getLineArtParallaxWeight(parallax.FADE_END), 0);
    assert.equal(flowModule.getLineArtParallaxWeight(1), 0);
    assert.ok(parallax.FADE_END < 0.6);
});

test('damps desktop pointer parallax inside the existing camera writer and cleans up listeners', () => {
    assert.match(sceneSource, /matchMedia\('\(pointer: fine\)'\)/);
    assert.match(sceneSource, /addEventListener\('pointermove', handlePointerMove/);
    assert.match(sceneSource, /addEventListener\('pointerleave', resetPointer/);
    assert.match(sceneSource, /addEventListener\('blur', resetPointer/);
    assert.match(sceneSource, /removeEventListener\('pointermove', handlePointerMove/);
    assert.match(sceneSource, /removeEventListener\('pointerleave', resetPointer/);
    assert.match(sceneSource, /removeEventListener\('blur', resetPointer/);
    assert.match(sceneSource, /THREE\.MathUtils\.damp[\s\S]*STATION_ENTRY_PARALLAX\.DAMPING/);
    assert.match(sceneSource, /getLineArtParallaxWeight\(value\)/);
    assert.match(sceneSource, /camera\.position\.copy\(positionRef\.current\);[\s\S]*camera\.lookAt\(lookRef\.current\)/);
    assert.doesNotMatch(sceneSource, /<group[^>]+ref=\{[^}]*parallax/i);
});

test('creates a deterministic monochrome carriage floor texture', () => {
    assert.match(materialSource, /const createCarriageFloorTexture/);
    assert.match(materialSource, /seededNoise\(1907\)/);
    assert.match(materialSource, /index < 32/);
    assert.match(materialSource, /index < 8/);
    assert.match(materialSource, /repeat: \[1, 4\]/);
    assert.match(materialSource, /const floorPatternTexture = createCarriageFloorTexture\(\)/);
    assert.match(materialSource, /floorPatternTexture,/);
    assert.match(materialSource, /floorPattern: new THREE\.MeshBasicMaterial/);
    assert.match(materialSource, /alphaMap: floorPatternTexture/);
});

test('adds a bounded floor detail layer above the existing carriage floor', () => {
    assert.match(floorSource, /const LineArtCarriageFloor/);
    assert.match(floorSource, /name="carriage-floor-pattern"/);
    assert.match(floorSource, /<planeGeometry args=\{\[6\.12, length - 1\]\}/);
    assert.match(floorSource, /<Material value=\{materials\.floorPattern\}/);
    assert.match(sceneSource, /<LineArtCarriageFloor/);
});

test('uses static seams and wear marks without raised aisle bars', () => {
    assert.match(floorSource, /floorSeamGeometry/);
    assert.match(floorSource, /floorWearGeometry/);
    assert.doesNotMatch(floorSource, /floorStripTransforms/);
    assert.doesNotMatch(floorSource, /name="carriage-floor-anti-slip-strips"/);
    assert.doesNotMatch(floorSource, /<boxGeometry args=\{\[2\.35, 0\.012, 0\.065\]\}/);
    assert.doesNotMatch(floorSource, /applyInstanceTransforms/);
    assert.doesNotMatch(floorSource, /useFrame/);
});

test('gives the carriage floor enough monochrome contrast to remain legible in the lit interior', () => {
    assert.match(materialSource, /floorBase: new THREE\.MeshBasicMaterial/);
    assert.match(materialSource, /color: TRAIN_INTERIOR_STYLE\.floor\.base/);
    assert.match(
        materialSource,
        /floorPattern: new THREE\.MeshBasicMaterial\(\{[\s\S]*color: INK_BLACK[\s\S]*opacity: 0\.26/
    );
    assert.match(
        floorSource,
        /args=\{\[FLOOR_WIDTH, FLOOR_HEIGHT, length\]\}[\s\S]{0,180}materials\.floorBase/
    );
    assert.doesNotMatch(floorSource, /carriage-floor-anti-slip-strips/);
});

test('does not render the broad gray aisle blocks that obscured every shared carriage floor', () => {
    assert.doesNotMatch(materialSource, /floorPanel: new THREE\.MeshBasicMaterial/);
    assert.doesNotMatch(floorSource, /floorPanelTransforms/);
    assert.doesNotMatch(floorSource, /carriage-floor-panel-insets/);
    assert.doesNotMatch(floorSource, /<boxGeometry args=\{\[2\.7, 0\.014, 2\.2\]\}/);
    assert.doesNotMatch(floorSource, /materials\.floorPanel/);
    assert.match(floorSource, /lineBasicMaterial color=\{INK_GRAY\} transparent opacity=\{0\.46\}/);
    assert.match(floorSource, /lineBasicMaterial color=\{INK_BLACK\} transparent opacity=\{0\.3\}/);
});

test('keeps the exterior underfloor below the visible carriage floor instead of covering it', () => {
    assert.match(sceneSource, /name="train-underfloor-base"/);
    assert.match(
        sceneSource,
        /name="train-underfloor-base"[\s\S]{0,180}args=\{\[6\.65, 0\.26, TRAIN_LENGTH\]\}[\s\S]{0,120}position=\{\[TRAIN_CENTER_X, -1\.84, TRAIN_CENTER_Z\]\}/
    );
});

test('uses the route-carriage floor height for boarding and removes both temporary floor blocks', () => {
    assert.match(sceneSource, /TRAIN_CARRIAGE_FLOOR_Y/);
    assert.match(
        sceneSource,
        /<LineArtCarriageFloor[\s\S]{0,220}floorCenterY=\{TRAIN_CARRIAGE_FLOOR_Y\}/
    );
    assert.doesNotMatch(
        sceneSource,
        /args=\{\[2\.65, 0\.08, 3\.12\]\}[\s\S]{0,120}position=\{\[1\.98, -1\.42, SIDE_DOOR_Z\]\}/
    );
    assert.doesNotMatch(
        sceneSource,
        /args=\{\[1\.2, 0\.05, 8\]\}[\s\S]{0,120}position=\{\[TRAIN_CENTER_X, -1\.39, -1\.25\]\}/
    );
});
