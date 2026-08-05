import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (file) => readFile(path.join(root, file), 'utf8');

const batchSource = await read('src/components/canvas/train/FurnishingInstanceBatch.jsx').catch(() => '');
const fixturesSource = await read('src/components/canvas/train/SharedCarriageFixtures.jsx').catch(() => '');
const tracesSource = await read('src/components/canvas/train/PassengerTraces.jsx').catch(() => '');
const themeSource = await read('src/components/canvas/train/CarriageThemeZone.jsx').catch(() => '');
const layerSource = await read('src/components/canvas/train/CarriageFurnishingLayer.jsx').catch(() => '');

test('renders repeated furnishings through non-raycast instanced batches', () => {
    assert.match(batchSource, /<instancedMesh/);
    assert.match(batchSource, /raycast=\{DISABLED_RAYCAST\}/);
    assert.match(batchSource, /setMatrixAt/);
    assert.doesNotMatch(batchSource, /onClick|onPointerOver|onPointerEnter/);
});

test('uses one frame callback for both strap roots and none for static traces', () => {
    assert.equal((layerSource.match(/useFrame\(/g) ?? []).length, 1);
    assert.equal((fixturesSource.match(/useFrame\(/g) ?? []).length, 0);
    assert.match(layerSource, /leftStrapRef/);
    assert.match(layerSource, /rightStrapRef/);
    assert.doesNotMatch(tracesSource, /useFrame\(/);
});

test('does not allocate Three.js objects inside the fixture frame callback', () => {
    assert.notEqual(layerSource.indexOf('useFrame('), -1);
    const frameBody = layerSource.slice(layerSource.indexOf('useFrame('));
    assert.doesNotMatch(frameBody, /new THREE\./);
    assert.doesNotMatch(frameBody, /new Array|Array\.from/);
});

test('renders the centrally configured non-interactive signature bay', () => {
    assert.match(themeSource, /theme\.placement\.position/);
    assert.match(themeSource, /theme\.parts/);
    assert.match(themeSource, /theme\.label/);
    assert.match(themeSource, /theme\.detail/);
    assert.match(themeSource, /CabinSketch-Bold\.ttf/);
    assert.doesNotMatch(themeSource, /onClick|onPointerOver|onPointerEnter|useFrame/);
});

test('LOW detail renders only the primary silhouette and label', () => {
    assert.match(themeSource, /lowDetail \? parts\.slice\(0, 1\) : parts/);
});

test('composes fixtures, traces, and exactly one optional theme', () => {
    assert.match(layerSource, /<SharedCarriageFixtures/);
    assert.match(layerSource, /<PassengerTraces/);
    assert.match(layerSource, /<CarriageThemeZone/);
    assert.match(layerSource, /getCarriageFurnishingConfig/);
});

test('adds passengers and one clickable wall-art layer without pointer handlers on the parent', () => {
    assert.match(layerSource, /<CarriagePassengerLayer/);
    assert.match(layerSource, /<CarriageWallArtLayer/);
    assert.doesNotMatch(layerSource, /onClick|onPointerOver|onPointerEnter/);
});
