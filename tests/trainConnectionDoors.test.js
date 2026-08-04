import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

let connectionDoors = {};

try {
    connectionDoors = await import('../src/utils/trainConnectionDoors.js');
} catch {
    // RED phase: the shared manual connection-door gate does not exist yet.
}

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const carriageSource = await readFile(
    path.join(projectRoot, 'src/components/canvas/train/TrainCarriage.jsx'),
    'utf8'
);
const cameraSource = await readFile(
    path.join(projectRoot, 'src/hooks/useInfiniteCamera.js'),
    'utf8'
);
const sideDoorSource = await readFile(
    path.join(projectRoot, 'src/components/canvas/train/LiminalSideDoorPortal.jsx'),
    'utf8'
);
const texturePreloadSource = await readFile(
    path.join(projectRoot, 'src/config/texturePreloadList.js'),
    'utf8'
);
const woodMaterialSource = await readFile(
    path.join(projectRoot, 'src/components/canvas/train/trainDoorWoodMaterial.js'),
    'utf8'
);

test('clamps forward travel at the first closed inter-carriage door', () => {
    assert.equal(typeof connectionDoors.constrainTrainCameraZ, 'function');
    assert.equal(typeof connectionDoors.getConnectionGateZ, 'function');
    const result = connectionDoors.constrainTrainCameraZ?.({
        currentZ: -18,
        proposedZ: -28,
        openConnectionIds: []
    });

    assert.equal(result, connectionDoors.getConnectionGateZ?.(0));
});

test('allows travel only after that exact connection door has been opened', () => {
    assert.equal(typeof connectionDoors.getConnectionDoorId, 'function');
    const firstDoorId = connectionDoors.getConnectionDoorId?.(0);
    const result = connectionDoors.constrainTrainCameraZ?.({
        currentZ: -18,
        proposedZ: -28,
        openConnectionIds: [firstDoorId]
    });

    assert.equal(result, -28);
});

test('renders a closed clickable mechanical door with a proximity prompt', () => {
    assert.match(carriageSource, /InterCarriageDoor/);
    assert.match(carriageSource, /CLICK TO OPEN/);
    assert.match(carriageSource, /onClick/);
    assert.match(carriageSource, /isNear/);
});

test('builds solid end walls on both sides of every closed connection door', () => {
    assert.match(carriageSource, /name="inter-carriage-end-wall-left"/);
    assert.match(carriageSource, /name="inter-carriage-end-wall-right"/);
    assert.match(
        carriageSource,
        /name="inter-carriage-end-wall-left"[\s\S]{0,180}args=\{\[2\.14, 2\.95, 0\.2\]\}/
    );
    assert.match(
        carriageSource,
        /name="inter-carriage-end-wall-right"[\s\S]{0,180}args=\{\[2\.14, 2\.95, 0\.2\]\}/
    );
    assert.doesNotMatch(carriageSource, /inter-carriage.*black.*mask/i);
});

test('closes the space above every connection door with a roof-shaped solid wall', () => {
    assert.match(carriageSource, /name="inter-carriage-end-wall-upper"/);
    assert.match(carriageSource, /createCarriageEndWallUpperShape/);
    assert.match(carriageSource, /new THREE\.ExtrudeGeometry/);
    assert.match(carriageSource, /shape\.lineTo\(0, 1\.57\)/);
});

test('overlaps the closed connection panels so the centre seam cannot reveal the next carriage', () => {
    assert.match(carriageSource, /const CONNECTION_DOOR_PANEL_WIDTH = 1\.12/);
    assert.match(carriageSource, /const CONNECTION_DOOR_CLOSED_X = 0\.55/);
    assert.match(carriageSource, /args=\{\[CONNECTION_DOOR_PANEL_WIDTH, 2\.42, 0\.16\]\}/);
});

test('preloads one wood texture and reveals it smoothly on side-door hover', () => {
    assert.match(texturePreloadSource, /\/textures\/corridor\/floor_wood\.webp/);
    assert.match(sideDoorSource, /useTexture\('\/textures\/corridor\/floor_wood\.webp'\)/);
    assert.match(woodMaterialSource, /uReveal/);
    assert.match(sideDoorSource, /THREE\.MathUtils\.damp/);
    assert.match(sideDoorSource, /onPointerOver/);
    assert.match(sideDoorSource, /onPointerOut/);
    assert.match(sideDoorSource, /document\.body\.style\.cursor = 'pointer'/);
});

test('applies the connection constraint before updating scroll target Z', () => {
    assert.match(cameraSource, /constrainCameraZ/);
    assert.match(cameraSource, /applyScrollDelta/);
});

test('door proximity state is scheduled only when its boolean value changes', () => {
    [carriageSource, sideDoorSource].forEach((source) => {
        assert.match(source, /const isNearRef = useRef\(false\)/);
        assert.match(source, /if \(nextIsNear !== isNearRef\.current\)/);
        assert.doesNotMatch(source, /setIsNear\(\(current\) =>/);
    });
});
