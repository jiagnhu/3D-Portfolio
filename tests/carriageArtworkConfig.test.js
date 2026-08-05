import test from 'node:test';
import assert from 'node:assert/strict';

import { getCarriageFurnishingConfig } from '../src/config/carriageFurnishingConfig.js';
import {
    CARRIAGE_ARTWORK_DRAW_CALL_BUDGET,
    artworkPlacementsOverlap,
    getCarriageArtworkConfig
} from '../src/config/carriageArtworkConfig.js';
import { isFurnishingPlacementClear } from '../src/utils/trainCarriageGeometry.js';

const carriage = (roomId, side, segmentIndex) => ({
    id: `carriage-${segmentIndex}`,
    segmentIndex,
    destination: roomId ? { roomId, side } : null,
    doors: roomId ? [{ side, relativeZ: -18 }] : [],
    displays: []
});

const build = (config, lowDetail = false) => {
    const furnishing = getCarriageFurnishingConfig(config, { length: 32, lowDetail });
    const reservedPlacements = [
        ...furnishing.shared,
        ...furnishing.traces,
        ...(furnishing.theme ? [furnishing.theme.placement] : [])
    ];
    return {
        furnishing,
        artwork: getCarriageArtworkConfig(config, {
            length: 32,
            lowDetail,
            reservedPlacements
        })
    };
};

test('keeps one matching theme poster and bounded artwork density', () => {
    ['gallery', 'studio', 'about', 'contact'].forEach((roomId, index) => {
        const full = build(carriage(roomId, index % 2 ? 'right' : 'left', index)).artwork;
        const low = build(carriage(roomId, index % 2 ? 'right' : 'left', index), true).artwork;
        assert.ok(full.items.length >= 3 && full.items.length <= 5);
        assert.ok(low.items.length >= 2 && low.items.length <= 3);
        assert.equal(full.items.filter(({ role }) => role === 'theme').length, 1);
        assert.equal(full.items.find(({ role }) => role === 'theme').id, `theme-${roomId}`);
    });
});

test('gives later route carriages cultural artwork without an invented theme', () => {
    const result = build(carriage(null, null, 8)).artwork;
    assert.ok(result.items.length >= 3 && result.items.length <= 5);
    assert.equal(result.items.some(({ role }) => role === 'theme'), false);
});

test('is deterministic while adjacent carriages receive different sequences', () => {
    const first = build(carriage('gallery', 'left', 0)).artwork.items.map(({ id }) => id);
    const remount = build(carriage('gallery', 'left', 0)).artwork.items.map(({ id }) => id);
    const adjacent = build(carriage('studio', 'right', 1)).artwork.items.map(({ id }) => id);
    assert.deepEqual(remount, first);
    assert.notDeepEqual(adjacent, first);
});

test('keeps wall art clear of train geometry and existing furnishings', () => {
    ['gallery', 'studio', 'about', 'contact'].forEach((roomId, index) => {
        const config = carriage(roomId, index % 2 ? 'right' : 'left', index);
        const { furnishing, artwork } = build(config);
        const reserved = [
            ...furnishing.shared,
            ...furnishing.traces,
            furnishing.theme.placement
        ];
        artwork.items.forEach(({ placement }) => {
            assert.equal(isFurnishingPlacementClear(placement, {
                length: 32,
                door: config.doors[0],
                displayRanges: [{ side: 'right', centerZ: 4.5, halfZ: 0.95 }]
            }), true, placement.id);
            assert.equal(reserved.some((item) => artworkPlacementsOverlap(placement, item)), false);
        });
    });
});

test('keeps artwork inside the approved three-call batch budget', () => {
    assert.deepEqual(CARRIAGE_ARTWORK_DRAW_CALL_BUDGET, { full: 3, low: 3 });
    assert.equal(build(carriage('gallery', 'left', 0)).artwork.drawCalls, 3);
});
