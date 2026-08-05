import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const read = (path) => readFile(path, 'utf8').catch(() => '');
const passengerSource = await read('src/components/canvas/train/CarriagePassengerLayer.jsx');
const geometrySource = await read('src/components/canvas/train/passengerGeometry.js');
const fixtureSource = await read('src/components/canvas/train/SharedCarriageFixtures.jsx');
const layerSource = await read('src/components/canvas/train/CarriageFurnishingLayer.jsx');
const resourcesSource = await read('src/components/canvas/train/carriageFurnishingResources.js');
const atlasBatchSource = await read('src/components/canvas/train/AtlasInstanceBatch.jsx');
const atlasMaterialSource = await read('src/components/canvas/train/carriageAtlasMaterial.js');

test('renders each paper passenger as one atlas-backed hover-only cutout', () => {
    assert.match(passengerSource, /AtlasInstanceBatch/);
    assert.match(passengerSource, /staticCharacters/);
    assert.match(passengerSource, /colorOnHover/);
    assert.doesNotMatch(passengerSource, /onClick|onPointerOver|onPointerEnter/);
    assert.match(geometrySource, /buildPassengerSprite/);
    assert.equal((passengerSource.match(/<AtlasInstanceBatch/g) ?? []).length, 2);
    assert.doesNotMatch(passengerSource, /FurnishingInstanceBatch/);
    assert.doesNotMatch(geometrySource, /buildPassengerBodyParts|buildPassengerHead|head-backing/);
});

test('keeps one optional animated root and none in LOW', () => {
    assert.match(passengerSource, /animatedCharacters/);
    assert.match(passengerSource, /animatedPassengerRef/);
    assert.match(passengerSource, /lowDetail/);
    assert.doesNotMatch(passengerSource, /useFrame\(/);
});

test('shares one transparent full-character atlas instead of 3D passenger geometry', () => {
    assert.match(resourcesSource, /zodiacPassengers:\s*loadManagedTexture\(ZODIAC_PASSENGER_ATLAS_PATH\)/);
    assert.match(resourcesSource, /zodiacPassengers:\s*createPassengerAtlasMaterial\(textures\.zodiacPassengers\)/);
    assert.match(resourcesSource, /texture\.anisotropy = 8/);
    assert.match(passengerSource, /material=\{resources\.materials\.zodiacPassengers\}/);
    assert.doesNotMatch(resourcesSource, /passengerBody|CapsuleGeometry/);
});

test('fades one hovered passenger from grayscale to atlas color without click behavior', () => {
    assert.match(atlasBatchSource, /instanceColorMix/);
    assert.match(atlasBatchSource, /requestAnimationFrame/);
    assert.match(atlasBatchSource, /onPointerOver/);
    assert.match(atlasBatchSource, /onPointerOut/);
    assert.match(atlasMaterialSource, /createPassengerAtlasMaterial/);
    assert.match(atlasMaterialSource, /pow\(luminance, 0\.7\)/);
    assert.match(atlasMaterialSource, /mix\(grayscale, sampled\.rgb, vColorMix\)/);
    assert.doesNotMatch(passengerSource, /onSelect/);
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
