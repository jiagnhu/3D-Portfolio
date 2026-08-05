import test from 'node:test';
import assert from 'node:assert/strict';

import {
    getCarriageDoorLocalZ,
    getCarriageWindowPositions,
    isFurnishingPlacementClear
} from '../src/utils/trainCarriageGeometry.js';

const door = Object.freeze({ side: 'left', relativeZ: -18 });
const context = Object.freeze({
    length: 32,
    door,
    displayRanges: Object.freeze([
        Object.freeze({ side: 'right', centerZ: 4.5, halfZ: 0.95 })
    ])
});

const placement = (overrides = {}) => ({
    id: 'fixture',
    category: 'wall',
    side: 'left',
    surface: 'wall',
    position: [-3.32, 0.2, 5],
    bounds: [0.12, 0.4, 0.7],
    ...overrides
});

test('shares the exact side-door and window layout used by the carriage', () => {
    assert.equal(getCarriageDoorLocalZ(door, 32), 0);
    assert.deepEqual(getCarriageWindowPositions({ length: 32, door }), [9, -9]);
});

test('accepts a wall fixture on the solid pillar between door and window', () => {
    assert.equal(isFurnishingPlacementClear(placement(), context), true);
});

test('rejects aisle, side-door, connection, window, and display collisions', () => {
    assert.equal(isFurnishingPlacementClear(placement({
        category: 'floor',
        position: [-1.2, -1.3, 6]
    }), context), false);
    assert.equal(isFurnishingPlacementClear(placement({
        position: [-3.32, 0.2, 0]
    }), context), false);
    assert.equal(isFurnishingPlacementClear(placement({
        position: [-3.32, 0.2, 14]
    }), context), false);
    assert.equal(isFurnishingPlacementClear(placement({
        position: [-3.32, 0.2, 9]
    }), context), false);
    assert.equal(isFurnishingPlacementClear(placement({
        side: 'right',
        position: [3.32, 0.2, 4.5]
    }), context), false);
});

test('rejects low hanging geometry inside the camera envelope', () => {
    assert.equal(isFurnishingPlacementClear(placement({
        category: 'overhead',
        side: 'center',
        surface: 'ceiling',
        position: [0, 0.3, 5],
        bounds: [0.4, 0.35, 0.4]
    }), context), false);
});
