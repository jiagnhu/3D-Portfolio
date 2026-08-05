import test from 'node:test';
import assert from 'node:assert/strict';
import { access, stat } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import * as THREE from 'three';

let doorDecal = {};
let doorWood = {};

try {
    doorDecal = await import('../src/components/canvas/train/trainDoorDecalMaterial.js');
} catch {
    // RED phase: the shared grayscale-to-color door decal material does not exist yet.
}

try {
    doorWood = await import('../src/components/canvas/train/trainDoorWoodMaterial.js');
} catch {
    // RED phase: the door reveal palette has not been exposed yet.
}

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const portalSource = await import('node:fs/promises').then(({ readFile }) => readFile(
    path.join(projectRoot, 'src/components/canvas/train/LiminalSideDoorPortal.jsx'),
    'utf8'
));
const preloadSource = await import('node:fs/promises').then(({ readFile }) => readFile(
    path.join(projectRoot, 'src/config/texturePreloadList.js'),
    'utf8'
));
const publicAssetPath = '/textures/train/doors/liminal-door-decal.webp';
const localAssetPath = path.join(projectRoot, 'public', publicAssetPath.slice(1));

test('maps paired door decals according to the wall side', () => {
    assert.equal(typeof doorDecal.createTrainDoorDecalMaterials, 'function');
    assert.equal(typeof doorDecal.setTrainDoorDecalReveal, 'function');

    const texture = new THREE.Texture();
    const leftWall = doorDecal.createTrainDoorDecalMaterials?.(texture, -1);
    const rightWall = doorDecal.createTrainDoorDecalMaterials?.(texture, 1);

    assert.deepEqual(leftWall?.left.uniforms.uAtlasRect.value.toArray(), [0.5, 0, 0.5, 1]);
    assert.deepEqual(leftWall?.right.uniforms.uAtlasRect.value.toArray(), [0, 0, 0.5, 1]);
    assert.deepEqual(rightWall?.left.uniforms.uAtlasRect.value.toArray(), [0, 0, 0.5, 1]);
    assert.deepEqual(rightWall?.right.uniforms.uAtlasRect.value.toArray(), [0.5, 0, 0.5, 1]);

    doorDecal.setTrainDoorDecalReveal?.(leftWall.all, 0.65);
    [leftWall, rightWall].forEach((materials) => {
        assert.equal(materials.all.length, 2);
        materials.all.forEach((material) => {
            assert.equal(material.uniforms.uColorMix.value, materials === leftWall ? 0.65 : 0);
            assert.equal(material.transparent, true);
            assert.equal(material.depthWrite, false);
            material.dispose();
        });
    });
});

test('mounts each decal half on its moving panel and reuses the existing hover target', () => {
    assert.match(portalSource, /useTexture\(LIMINAL_DOOR_DECAL_PATH\)/);
    assert.match(portalSource, /createTrainDoorDecalMaterials\(decalTexture, sideDirection\)/);
    assert.match(portalSource, /name="side-door-decal-left"/);
    assert.match(portalSource, /name="side-door-decal-right"/);
    assert.match(portalSource, /setTrainDoorDecalReveal\(decalMaterials\.all, revealRef\.current\)/);
    assert.match(portalSource, /onPointerOver=\{handlePointerOver\}/);
    assert.match(portalSource, /onPointerOut=\{handlePointerOut\}/);
    assert.doesNotMatch(portalSource, /decal.*onClick|onClick.*decal/i);
});

test('uses a dark cold palette for the colored door reveal', () => {
    assert.equal(typeof doorWood.MYSTIC_WOOD_REVEAL_PALETTE, 'object');
    assert.equal(typeof doorWood.createWoodRevealMaterial, 'function');

    const texture = new THREE.Texture();
    const material = doorWood.createWoodRevealMaterial?.(texture, '#d0cfc9');
    const dark = material?.uniforms.uWoodDark.value;
    const light = material?.uniforms.uWoodLight.value;

    assert.ok(dark.b >= dark.r);
    assert.ok(light.b >= light.r);
    assert.ok(Math.max(light.r, light.g, light.b) < 0.35);
    assert.ok(material.uniforms.uHighlightStrength.value <= 0.03);
    material.dispose();
});

test('keeps the frame and destination marker monochrome during door reveal', () => {
    assert.match(portalSource, /reveal:\s*\[door\]/);
    assert.match(portalSource, /setWoodReveal\(woodMaterials\.reveal, revealRef\.current\)/);
});

test('preloads one bounded transparent production decal', async () => {
    let exists = true;
    try {
        await access(localAssetPath);
    } catch {
        exists = false;
    }
    assert.equal(exists, true);
    assert.match(preloadSource, /\/textures\/train\/doors\/liminal-door-decal\.webp/);

    const metadata = await sharp(localAssetPath).metadata();
    assert.equal(metadata.hasAlpha, true);
    assert.ok(metadata.width <= 1536);
    assert.ok(metadata.height <= 1536);
    assert.ok((await stat(localAssetPath)).size <= 900 * 1024);
});
