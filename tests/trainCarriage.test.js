import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import react from '@vitejs/plugin-react';
import { createLogger, createServer } from 'vite';

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const carriageSource = await readFile(
    path.join(projectRoot, 'src/components/canvas/train/TrainCarriage.jsx'),
    'utf8'
);
const entryMaterialSource = await readFile(
    path.join(projectRoot, 'src/components/canvas/entrance/lineArtMaterials.js'),
    'utf8'
);
const entrySceneSource = await readFile(
    path.join(projectRoot, 'src/components/canvas/entrance/LineArtStationScene.jsx'),
    'utf8'
);
const sharedFloorSource = await readFile(
    path.join(projectRoot, 'src/components/canvas/train/LineArtCarriageFloor.jsx'),
    'utf8'
).catch(() => '');
const carriageWindowSource = await readFile(
    path.join(projectRoot, 'src/components/canvas/train/CarriageWindowView.jsx'),
    'utf8'
).catch(() => '');
const corridorManagerSource = await readFile(
    path.join(projectRoot, 'src/components/canvas/corridor/InfiniteCorridorManager.jsx'),
    'utf8'
);
const furnishingLayerSource = await readFile(
    path.join(projectRoot, 'src/components/canvas/train/CarriageFurnishingLayer.jsx'),
    'utf8'
).catch(() => '');
const passengerLayerSource = await readFile(
    path.join(projectRoot, 'src/components/canvas/train/CarriagePassengerLayer.jsx'),
    'utf8'
);
const wallArtLayerSource = await readFile(
    path.join(projectRoot, 'src/components/canvas/train/CarriageWallArtLayer.jsx'),
    'utf8'
);
const corridorSegmentSource = await readFile(
    path.join(projectRoot, 'src/components/canvas/corridor/CorridorSegment.jsx'),
    'utf8'
);
const server = await createServer({
    root: projectRoot,
    configFile: false,
    appType: 'custom',
    customLogger: createLogger('silent'),
    plugins: [react()],
    optimizeDeps: { noDiscovery: true },
    server: { middlewareMode: true, hmr: false }
});

let carriageModule = {};
let carriageGeometry = {};
let lineStyle = {};
let interiorStyle = {};
let trainMotion = {};

try {
    carriageModule = await server.ssrLoadModule('/src/components/canvas/train/TrainCarriage.jsx');
} catch {
    // The first TDD run intentionally happens before the component exists.
}

try {
    carriageGeometry = await import('../src/utils/trainCarriageGeometry.js');
} catch {
    // The geometry helper is loaded separately to keep Fast Refresh boundaries clean.
}

try {
    lineStyle = await import('../src/components/canvas/train/trainLineStyle.js');
} catch {
    // The style module is loaded without Vite so it can also run in Node smoke tests.
}

try {
    interiorStyle = await import('../src/components/canvas/train/trainInteriorStyle.js');
} catch {
    // RED phase: shared entry/interior material constants do not exist yet.
}

try {
    trainMotion = await import('../src/utils/trainMotion.js');
} catch {
    // RED phase: the damped suspension model does not exist yet.
}

after(async () => {
    await server.close();
});

test('exports a reusable TrainCarriage component', () => {
    assert.equal(typeof carriageModule.default, 'function');
});

test('centers straight-wall gaps on the reused DoorSection position', () => {
    assert.equal(typeof carriageGeometry.buildWallSections, 'function');

    const sections = carriageGeometry.buildWallSections(
        'left',
        [{ side: 'left', relativeZ: -18 }],
        80
    );

    assert.deepEqual(sections, [
        { centerZ: -6.5, length: 13 },
        { centerZ: -49.5, length: 61 }
    ]);
});

test('positions the carriage shell at the center of its existing segment envelope', () => {
    const config = {
        id: 'carriage-01',
        segmentIndex: 0,
        number: '01',
        doors: [],
        displays: []
    };
    const element = carriageModule.default?.({ zStart: 10, length: 80, config });

    assert.equal(element?.type, 'group');
    assert.deepEqual(element?.props?.position, [0, 0, -30]);
    assert.equal(element?.props?.userData?.carriageId, 'carriage-01');
});

const createPilotElement = () => carriageModule.default?.({
    zStart: 10,
    length: 80,
    config: {
        id: 'carriage-01',
        segmentIndex: 0,
        number: '01',
        doors: [],
        displays: [
            { type: 'carriage-number', title: 'CARRIAGE 01', lines: [] },
            { type: 'route-board', title: 'ROUTE STATUS', lines: [] }
        ]
    }
});

test('keeps the route board above the primary forward view', () => {
    const element = createPilotElement();
    const visitChildren = (node) => {
        if (!node?.props) return [];
        const directChildren = [node.props.children].flat(Infinity).filter(Boolean);
        return directChildren.flatMap((child) => [child, ...visitChildren(child)]);
    };
    const children = visitChildren(element);
    const routeBoard = children.find((child) => child?.props?.display?.type === 'route-board');

    assert.ok(routeBoard?.props?.position?.[1] >= 1.1);
    assert.ok(routeBoard?.props?.width <= 2.6);
    assert.ok(routeBoard?.props?.height <= 0.75);
});

test('mounts the carriage-number board on the solid pillar between door and window', () => {
    assert.equal(typeof carriageGeometry.getCarriageNumberDisplayLayout, 'function');

    const layout = carriageGeometry.getCarriageNumberDisplayLayout?.(32, 3.5, 0.14);
    const boardMinZ = layout.position[2] - (layout.width / 2);
    const boardMaxZ = layout.position[2] + (layout.width / 2);
    const sideDoorMaxZ = 1.6;
    const forwardWindowMinZ = 9 - (4.7 / 2);
    const wallInnerFaceX = 3.5 - (0.14 / 2);
    const boardBackX = layout.position[0] + (layout.depth / 2);

    assert.ok(boardMinZ > sideDoorMaxZ);
    assert.ok(boardMaxZ < forwardWindowMinZ);
    assert.ok(boardBackX < wallInnerFaceX);
    assert.equal(layout.rotation[1], -Math.PI / 2);
});

test('keeps the formal carriage monochrome and avoids realtime point lights', () => {
    assert.match(lineStyle.TRAIN_LINE_COLORS?.ink ?? '', /^#/);
    assert.match(lineStyle.TRAIN_LINE_COLORS?.paper ?? '', /^#/);
    assert.equal(lineStyle.TRAIN_LINE_COLORS?.accent, '#6b6b66');
});

test('shares the approved entry-carriage floor palette with every route carriage', () => {
    assert.deepEqual(interiorStyle.TRAIN_INTERIOR_STYLE?.floor, {
        base: '#deddd7',
        seam: '#6f706e',
        wear: '#171717'
    });
});

test('uses a readable monochrome window field instead of a black void', () => {
    assert.deepEqual(interiorStyle.TRAIN_INTERIOR_STYLE?.window, {
        fog: '#aaa9a3',
        tunnel: '#73736f',
        structure: '#3f403e',
        light: '#deddd7'
    });
});

test('settles the carriage suspension after the train stops', () => {
    const state = trainMotion.createTrainMotionState?.(1);
    let maximumBounce = 0;

    for (let frame = 0; frame < 240; frame += 1) {
        trainMotion.stepTrainSuspension?.(state, {
            elapsedTime: frame / 60,
            delta: 1 / 60,
            movementFactor: 1
        });
        maximumBounce = Math.max(maximumBounce, Math.abs(state.vertical));
    }

    assert.ok(maximumBounce > 0.008);
    assert.ok(maximumBounce < 0.05);

    for (let frame = 240; frame < 600; frame += 1) {
        trainMotion.stepTrainSuspension?.(state, {
            elapsedTime: frame / 60,
            delta: 1 / 60,
            movementFactor: 0
        });
    }

    assert.ok(Math.abs(state.vertical) < 0.001);
    assert.ok(Math.abs(state.lean) < 0.001);
    assert.ok(Math.abs(state.verticalVelocity) < 0.001);
});

test('integrates the shared floor palette into entry and route carriages', () => {
    assert.match(entryMaterialSource, /TRAIN_INTERIOR_STYLE\.floor\.base/);
    assert.doesNotMatch(entryMaterialSource, /TRAIN_INTERIOR_STYLE\.floor\.panel/);
    assert.match(carriageSource, /LineArtCarriageFloor/);
    assert.match(sharedFloorSource, /materials\.floorBase/);
    assert.doesNotMatch(sharedFloorSource, /materials\.floorPanel/);
});

test('renders the entry and route floors through the same reusable component', () => {
    assert.match(sharedFloorSource, /const LineArtCarriageFloor/);
    assert.match(entrySceneSource, /<LineArtCarriageFloor/);
    assert.match(carriageSource, /<LineArtCarriageFloor/);
    assert.match(entrySceneSource, /floorCenterY=\{TRAIN_CARRIAGE_FLOOR_Y\}/);
    assert.match(carriageSource, /floorCenterY=\{TRAIN_CARRIAGE_FLOOR_Y\}/);
    assert.doesNotMatch(carriageSource, /const floorPanels/);
});

test('owns the shared route floor materials in the corridor manager lifecycle', () => {
    const managerStart = corridorManagerSource.indexOf('const InfiniteCorridorManager');
    const materialStart = corridorManagerSource.indexOf(
        'const floorMaterials = useMemo',
        managerStart
    );

    assert.ok(managerStart >= 0);
    assert.ok(materialStart > managerStart);
    assert.match(
        corridorManagerSource.slice(managerStart),
        /disposeLineArtMaterials\(floorMaterials\)/
    );
});

test('recomputes the active carriage window only after crossing a segment boundary', () => {
    assert.match(corridorManagerSource, /activeSegmentIndexRef\s*=\s*useRef\(0\)/);
    assert.match(
        corridorManagerSource,
        /if \(currentSegment === activeSegmentIndexRef\.current\) return;/
    );
    assert.match(
        corridorManagerSource,
        /activeSegmentIndexRef\.current\s*=\s*currentSegment;[\s\S]{0,160}getActiveSegmentIndices/
    );
});

test('drives route-carriage motion through the damped suspension state', () => {
    assert.match(carriageSource, /createTrainMotionState/);
    assert.match(carriageSource, /stepTrainSuspension/);
    assert.doesNotMatch(carriageSource, /position\.y = Math\.sin/);
});

test('mounts the shared clipped carriage window view', () => {
    assert.match(carriageSource, /import CarriageWindowView/);
    assert.match(carriageSource, /<CarriageWindowView/);
});

test('removes the leaking legacy window bar geometry', () => {
    assert.doesNotMatch(carriageSource, /MovingWindowBand/);
    assert.doesNotMatch(carriageSource, /streaksRef/);
    assert.doesNotMatch(carriageSource, /travelOffsetRef/);
    assert.doesNotMatch(carriageSource, /window-post-/);
    assert.doesNotMatch(carriageSource, /window-light-/);
    assert.doesNotMatch(carriageSource, /window-tunnel-/);
});

test('shares window resources and disposes them on unmount', () => {
    assert.match(carriageWindowSource, /useMemo\(\(\) => new THREE\.PlaneGeometry/);
    assert.match(carriageWindowSource, /createTrainWindowMaterial/);
    assert.match(carriageWindowSource, /geometry\.dispose\(\)/);
    assert.match(carriageWindowSource, /frameGeometry\.dispose\(\)/);
    assert.match(carriageWindowSource, /material\.dispose\(\)/);
    assert.doesNotMatch(
        carriageWindowSource,
        /new THREE\.[A-Za-z]+\([^)]*\)[\s\S]{0,120}useFrame/
    );
});

test('owns shared furnishing resources at the corridor-manager lifecycle', () => {
    assert.match(corridorManagerSource, /createCarriageFurnishingResources/);
    assert.match(corridorManagerSource, /disposeCarriageFurnishingResources\(furnishingResources\)/);
    assert.match(corridorManagerSource, /furnishingResources=\{furnishingResources\}/);
});

test('mounts one furnishing layer inside the existing carriage motion rig', () => {
    const rigStart = carriageSource.indexOf('<CarriageMotionRig');
    const rigEnd = carriageSource.indexOf('</CarriageMotionRig>');
    const layerStart = carriageSource.indexOf('<CarriageFurnishingLayer');
    assert.ok(rigStart >= 0 && layerStart > rigStart && layerStart < rigEnd);
    assert.match(corridorSegmentSource, /furnishingResources=\{furnishingResources\}/);
    assert.match(furnishingLayerSource, /getCarriageFurnishingConfig/);
});

test('does not introduce furnishing camera, input, light, or pointer ownership', () => {
    const sources = [carriageSource, furnishingLayerSource].join('\n');
    assert.doesNotMatch(furnishingLayerSource, /useThree|camera|addEventListener/);
    assert.doesNotMatch(furnishingLayerSource, /pointLight|spotLight|directionalLight/);
    assert.doesNotMatch(furnishingLayerSource, /onClick|onPointer/);
    assert.match(sources, /CarriageFurnishingLayer/);
});

test('composes artwork and zodiac passengers inside the existing moving furnishing layer', () => {
    const rigStart = carriageSource.indexOf('<CarriageMotionRig');
    const rigEnd = carriageSource.indexOf('</CarriageMotionRig>');
    const furnishingStart = carriageSource.indexOf('<CarriageFurnishingLayer');
    assert.ok(rigStart >= 0 && furnishingStart > rigStart && furnishingStart < rigEnd);
    assert.match(furnishingLayerSource, /<CarriagePassengerLayer/);
    assert.match(furnishingLayerSource, /<CarriageWallArtLayer/);
});

test('keeps passengers decorative and limits new pointer ownership to wall art', () => {
    assert.doesNotMatch(passengerLayerSource, /onClick|onPointerOver|onPointerEnter/);
    assert.match(wallArtLayerSource, /interactive/);
    assert.match(wallArtLayerSource, /layout:\s*'carriage-artwork'/);
    assert.doesNotMatch(passengerLayerSource, /useThree|camera|addEventListener/);
    assert.doesNotMatch(wallArtLayerSource, /useThree|camera|TrainJourneyController/);
});
