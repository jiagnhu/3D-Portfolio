import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

import { CARRIAGE_ARTWORK_DRAW_CALL_BUDGET } from '../src/config/carriageArtworkConfig.js';
import { CARRIAGE_PASSENGER_DRAW_CALL_BUDGET } from '../src/config/carriagePassengerConfig.js';

const read = (path) => readFile(path, 'utf8').catch(() => '');
const artSource = await read('src/components/canvas/train/CarriageWallArtLayer.jsx');
const layerSource = await read('src/components/canvas/train/CarriageFurnishingLayer.jsx');
const atlasSource = await read('src/components/canvas/train/AtlasInstanceBatch.jsx');

test('keeps only the atlas image batch interactive', () => {
    assert.match(artSource, /FurnishingInstanceBatch/);
    assert.match(artSource, /AtlasInstanceBatch/);
    assert.match(artSource, /interactive/);
    assert.match(artSource, /event\.stopPropagation\(\)/);
    assert.match(artSource, /layout:\s*'carriage-artwork'/);
    assert.match(atlasSource, /items\[event\.instanceId\]/);
    assert.doesNotMatch(artSource, /useFrame\(/);
});

test('composes deterministic artwork inside the furnishing layer', () => {
    assert.match(layerSource, /getCarriageArtworkConfig/);
    assert.match(layerSource, /<CarriageWallArtLayer/);
    assert.match(layerSource, /reservedPlacements/);
});

test('keeps combined passenger and artwork draw calls within new-feature budgets', () => {
    assert.ok(CARRIAGE_ARTWORK_DRAW_CALL_BUDGET.full + CARRIAGE_PASSENGER_DRAW_CALL_BUDGET.full <= 10);
    assert.ok(CARRIAGE_ARTWORK_DRAW_CALL_BUDGET.low + CARRIAGE_PASSENGER_DRAW_CALL_BUDGET.low <= 5);
});
