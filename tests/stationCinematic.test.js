import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const designRoot = path.join(
    projectRoot,
    'src/design/station-entry-cinematic-prototype'
);

const readOptional = async (filePath) => {
    try {
        return await readFile(filePath, 'utf8');
    } catch {
        return '';
    }
};

const html = await readOptional(path.join(projectRoot, 'station-entry-cinematic-prototype.html'));
const sceneSource = await readOptional(path.join(designRoot, 'CinematicStationScene.jsx'));
const materialSource = await readOptional(path.join(designRoot, 'proceduralMaterials.js'));

let qualityModule = {};
try {
    qualityModule = await import('../src/design/station-entry-cinematic-prototype/cinematicConfig.js');
} catch {
    // RED phase: the cinematic prototype does not exist yet.
}

test('provides an isolated cinematic station entry page', () => {
    assert.match(html, /station-entry-cinematic-prototype\/main\.jsx/);
});

test('uses only requested primitive geometry and instancing for repeated structures', () => {
    assert.match(sceneSource, /<boxGeometry/);
    assert.match(sceneSource, /<planeGeometry/);
    assert.match(sceneSource, /<cylinderGeometry/);
    assert.match(sceneSource, /<tubeGeometry/);
    assert.match(sceneSource, /<instancedMesh/);
    assert.doesNotMatch(sceneSource, /useGLTF|\.glb|\.gltf/i);
});

test('builds reusable procedural PBR texture channels in the browser', () => {
    assert.match(materialSource, /CanvasTexture/);
    assert.match(materialSource, /normalMap/);
    assert.match(materialSource, /roughnessMap/);
    assert.match(materialSource, /aoMap/);
    assert.match(materialSource, /metalnessMap/);
});

test('provides a low quality mode that disables expensive atmosphere features', () => {
    assert.equal(typeof qualityModule.getCinematicQuality, 'function');
    assert.deepEqual(qualityModule.getCinematicQuality('LOW'), {
        shadows: false,
        wetReflections: false,
        particles: 0,
        steam: false,
        flickerLights: 2,
        bloom: false,
        dpr: [1, 1]
    });
});

test('keeps every required station system explicit in the scene composition', () => {
    [
        'BrickWall',
        'VaultStructure',
        'WetPlatform',
        'TrackBed',
        'AgedTrain',
        'MechanicalClock',
        'StationSign',
        'PlatformProps',
        'Atmosphere'
    ].forEach((componentName) => {
        assert.match(sceneSource, new RegExp(componentName));
    });
});

test('train uses a hollow shell and a lit interior for the boarding camera', () => {
    assert.match(sceneSource, /const TrainInterior/);
    assert.match(sceneSource, /<TrainInterior materials=\{materials\}/);
    assert.doesNotMatch(sceneSource, /<boxGeometry args=\{\[6\.55, 3\.25, TRAIN_LENGTH\]\}/);
});
