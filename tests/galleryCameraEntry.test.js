import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

let galleryEntry = {};

try {
    galleryEntry = await import('../src/utils/galleryCameraEntry.js');
} catch {
    // RED phase: the shared original-camera contract does not exist yet.
}

const almostEqual = (actual, expected, tolerance = 1e-6) => {
    assert.ok(
        Math.abs(actual - expected) <= tolerance,
        `expected ${actual} to be within ${tolerance} of ${expected}`
    );
};

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const controllerSource = await readFile(
    path.join(projectRoot, 'src/components/canvas/train/TrainJourneyController.jsx'),
    'utf8'
);
const portalSource = await readFile(
    path.join(projectRoot, 'src/components/canvas/train/LiminalSideDoorPortal.jsx'),
    'utf8'
);

test('preserves the original Gallery camera and timing contract', () => {
    assert.deepEqual(galleryEntry.ORIGINAL_GALLERY_CAMERA, {
        fov: 60,
        near: 0.1,
        far: 150,
        enterDistance: 8,
        duration: 1.5,
        ease: 'power2.inOut',
        contentDelay: 0.2,
        contentDuration: 2.5,
        roomCommitDelayMs: 250
    });
});

test('reconstructs the original Gallery pose relative to RoomInterior', () => {
    const pose = galleryEntry.getOriginalGalleryRoomLocalPose?.();

    almostEqual(pose?.start.position.x, 0.042222168378921676);
    almostEqual(pose?.start.position.y, 0.6);
    almostEqual(pose?.start.position.z, 4.0720686647605735);
    almostEqual(pose?.end.position.x, 0.03193906259410556);
    almostEqual(pose?.end.position.y, 0.6);
    almostEqual(pose?.end.position.z, -3.927924050146826);
    almostEqual(pose?.direction.x, -0.001285388223102014);
    almostEqual(pose?.direction.z, -0.999999089363425);

    const distance = Math.hypot(
        pose.end.position.x - pose.start.position.x,
        pose.end.position.z - pose.start.position.z
    );
    almostEqual(distance, 8);
});

test('maps the original room-local Gallery entry through the train side door', () => {
    const left = galleryEntry.getTrainGalleryEntryPose?.({
        sideDirection: -1,
        doorWorldZ: -6
    });

    almostEqual(left?.start.position.x, 0.5720686647605735);
    almostEqual(left?.start.position.y, 0.28);
    almostEqual(left?.start.position.z, -6.04222216837892);
    almostEqual(left?.end.position.x, -7.427924050146826);
    almostEqual(left?.end.position.y, 0.28);
    almostEqual(left?.end.position.z, -6.03193906259411);
    almostEqual(left?.direction.x, -0.999999089363425);
    almostEqual(left?.direction.z, 0.001285388223101953);
});

test('hands the Gallery side door to the original straight camera flight', () => {
    assert.match(controllerSource, /getTrainGalleryEntryPose/);
    assert.match(controllerSource, /destination\.roomId === 'gallery'/);
    assert.match(controllerSource, /ORIGINAL_GALLERY_CAMERA\.duration/);
    assert.match(controllerSource, /ORIGINAL_GALLERY_CAMERA\.ease/);
    assert.match(controllerSource, /ORIGINAL_GALLERY_CAMERA\.roomCommitDelayMs/);
    assert.match(controllerSource, /camera\.updateProjectionMatrix\(\)/);
});

test('starts existing Gallery content only after side-door alignment completes', () => {
    const roomVisibleExpression = portalSource.slice(
        portalSource.indexOf('const roomVisible'),
        portalSource.indexOf('const woodMaterials')
    );

    assert.doesNotMatch(roomVisibleExpression, /TRAIN_JOURNEY_PHASES\.ARRIVING/);
    assert.match(roomVisibleExpression, /TRAIN_JOURNEY_PHASES\.DOOR_OPENING/);
});
