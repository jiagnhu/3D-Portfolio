import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const read = (path) => readFile(path, 'utf8').catch(() => '');
const passengerSource = await read('src/components/canvas/train/CarriagePassengerLayer.jsx');
const geometrySource = await read('src/components/canvas/train/passengerGeometry.js');
const fixtureSource = await read('src/components/canvas/train/SharedCarriageFixtures.jsx');
const layerSource = await read('src/components/canvas/train/CarriageFurnishingLayer.jsx');

test('renders static bodies and heads through non-raycast batches', () => {
    assert.match(passengerSource, /FurnishingInstanceBatch/);
    assert.match(passengerSource, /AtlasInstanceBatch/);
    assert.match(passengerSource, /staticCharacters/);
    assert.doesNotMatch(passengerSource, /onClick|onPointerOver|onPointerEnter/);
    assert.match(geometrySource, /buildPassengerBodyParts/);
    assert.match(geometrySource, /buildPassengerHead/);
    assert.match(geometrySource, /head-backing/);
    assert.match(geometrySource, /character\.presentation/);
    assert.match(geometrySource, /bottle|ticket/);
});

test('keeps one optional animated root and none in LOW', () => {
    assert.match(passengerSource, /animatedCharacters/);
    assert.match(passengerSource, /animatedPassengerRef/);
    assert.match(passengerSource, /lowDetail/);
    assert.doesNotMatch(passengerSource, /useFrame\(/);
});

test('owns exactly one furnishing frame callback above straps and passengers', () => {
    assert.equal((layerSource.match(/useFrame\(/g) ?? []).length, 1);
    assert.equal((fixtureSource.match(/useFrame\(/g) ?? []).length, 0);
    assert.match(layerSource, /leftStrapRef/);
    assert.match(layerSource, /rightStrapRef/);
    assert.match(layerSource, /animatedPassengerRef/);
});

test('does not allocate Three objects or arrays in the shared frame callback', () => {
    const body = layerSource.slice(layerSource.indexOf('useFrame('));
    assert.doesNotMatch(body, /new THREE\.|new Array|Array\.from|\[\.\.\./);
});
