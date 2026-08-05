import test from 'node:test';
import assert from 'node:assert/strict';

import {
    CARRIAGE_FURNISHING_DRAW_CALL_BUDGET,
    CARRIAGE_FURNISHING_INSTANCE_BUDGET,
    CARRIAGE_FURNISHING_THEME_BY_ROOM,
    estimateCarriageFurnishingInstances,
    getCarriageFurnishingConfig
} from '../src/config/carriageFurnishingConfig.js';
import { isFurnishingPlacementClear } from '../src/utils/trainCarriageGeometry.js';

const createCarriage = (roomId, side, segmentIndex = 0) => ({
    id: `carriage-${segmentIndex + 1}`,
    segmentIndex,
    destination: roomId ? { roomId, side } : null,
    doors: roomId ? [{ side, relativeZ: -18 }] : [],
    displays: []
});

test('maps each existing destination to one approved furnishing theme', () => {
    assert.deepEqual(CARRIAGE_FURNISHING_THEME_BY_ROOM, {
        gallery: 'gallery-archive',
        studio: 'studio-engineering',
        about: 'about-journey',
        contact: 'contact-communications'
    });
});

test('keeps the approved full and LOW draw-call budgets explicit', () => {
    assert.deepEqual(CARRIAGE_FURNISHING_DRAW_CALL_BUDGET, {
        full: 12,
        low: 6
    });
});

test('keeps expanded instance counts within explicit full and LOW budgets', () => {
    const carriage = createCarriage('gallery', 'left');
    const full = getCarriageFurnishingConfig(carriage, {
        length: 32,
        lowDetail: false
    });
    const low = getCarriageFurnishingConfig(carriage, {
        length: 32,
        lowDetail: true
    });

    assert.deepEqual(CARRIAGE_FURNISHING_INSTANCE_BUDGET, {
        full: 72,
        low: 40
    });
    assert.ok(estimateCarriageFurnishingInstances(full, false)
        <= CARRIAGE_FURNISHING_INSTANCE_BUDGET.full);
    assert.ok(estimateCarriageFurnishingInstances(low, true)
        <= CARRIAGE_FURNISHING_INSTANCE_BUDGET.low);
});

test('returns shared fixtures for project and later route carriages', () => {
    const project = getCarriageFurnishingConfig(
        createCarriage('gallery', 'left'),
        { length: 32, lowDetail: false }
    );
    const later = getCarriageFurnishingConfig(
        createCarriage(null, null, 5),
        { length: 32, lowDetail: false }
    );

    assert.ok(project.shared.length >= 12);
    assert.ok(later.shared.length >= 12);
    assert.equal(project.theme.kind, 'gallery-archive');
    assert.equal(later.theme, null);
});

test('keeps every configured placement outside reserved geometry', () => {
    ['gallery', 'studio', 'about', 'contact'].forEach((roomId, index) => {
        const side = index % 2 === 0 ? 'left' : 'right';
        const carriage = createCarriage(roomId, side, index);
        const result = getCarriageFurnishingConfig(
            carriage,
            { length: 32, lowDetail: false }
        );
        const displayRanges = [{ side: 'right', centerZ: 4.5, halfZ: 0.95 }];

        [...result.shared, ...result.traces, result.theme.placement].forEach((item) => {
            assert.equal(isFurnishingPlacementClear(item, {
                length: 32,
                door: carriage.doors[0],
                displayRanges
            }), true, item.id);
        });
    });
});

test('keeps every theme part inside its validated rotated anchor bounds', () => {
    ['gallery', 'studio', 'about', 'contact'].forEach((roomId, index) => {
        const result = getCarriageFurnishingConfig(
            createCarriage(roomId, index % 2 === 0 ? 'left' : 'right', index),
            { length: 32, lowDetail: false }
        );
        const [halfX, halfY, halfZ] = result.theme.placement.bounds;

        result.theme.parts.forEach((part) => {
            assert.ok(Math.abs(part.position[0]) + (part.scale[0] / 2) <= halfZ, part.id);
            assert.ok(Math.abs(part.position[1]) + (part.scale[1] / 2) <= halfY, part.id);
            assert.ok(Math.abs(part.position[2]) + (part.scale[2] / 2) <= halfX, part.id);
        });
    });
});

test('LOW detail keeps silhouettes and one static strap row while removing traces', () => {
    const carriage = createCarriage('studio', 'right', 1);
    const full = getCarriageFurnishingConfig(
        carriage,
        { length: 32, lowDetail: false }
    );
    const low = getCarriageFurnishingConfig(
        carriage,
        { length: 32, lowDetail: true }
    );

    assert.ok(low.shared.length < full.shared.length);
    assert.equal(low.traces.length, 0);
    assert.equal(low.shared.filter((item) => item.kind === 'strap-row').length, 1);
    assert.equal(low.theme.kind, 'studio-engineering');
});

test('selects passenger traces deterministically from the carriage index', () => {
    const first = getCarriageFurnishingConfig(
        createCarriage('gallery', 'left', 0),
        { length: 32, lowDetail: false }
    );
    const second = getCarriageFurnishingConfig(
        createCarriage('studio', 'right', 1),
        { length: 32, lowDetail: false }
    );
    const remounted = getCarriageFurnishingConfig(
        createCarriage('gallery', 'left', 0),
        { length: 32, lowDetail: false }
    );

    assert.notDeepEqual(first.traces.map(({ id }) => id), second.traces.map(({ id }) => id));
    assert.deepEqual(first.traces.map(({ id }) => id), remounted.traces.map(({ id }) => id));
    assert.ok(first.traces.length >= 3 && first.traces.length <= 5);
});
