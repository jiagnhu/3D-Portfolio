import {
    CARRIAGE_ARTWORK_CATALOG,
    CARRIAGE_THEME_ARTWORK_BY_ROOM,
    getCarriageArtworkById
} from './carriageArtworkCatalog.js';
import {
    getCarriageNumberDisplayLayout,
    isFurnishingPlacementClear
} from '../utils/trainCarriageGeometry.js';

export const CARRIAGE_ARTWORK_DRAW_CALL_BUDGET = Object.freeze({ full: 3, low: 3 });

const anchor = (id, side, z) => Object.freeze({
    id,
    kind: 'wall-artwork',
    category: 'wall',
    surface: 'wall',
    side,
    position: Object.freeze([side === 'left' ? -3.39 : 3.39, 0.25, z]),
    bounds: Object.freeze([0.06, 0.52, 0.66]),
    rotation: Object.freeze([0, 0, 0]),
    scale: Object.freeze([0.08, 1, 1.24])
});

const ANCHORS = Object.freeze([
    anchor('art-left-forward-end', 'left', 12.1),
    anchor('art-right-forward-end', 'right', 12.1),
    anchor('art-left-forward-pillar', 'left', 5.1),
    anchor('art-right-forward-pillar', 'right', 5.1),
    anchor('art-left-center', 'left', 0),
    anchor('art-right-center', 'right', 0),
    anchor('art-left-rear-pillar', 'left', -5.1),
    anchor('art-right-rear-pillar', 'right', -5.1),
    anchor('art-left-rear-end', 'left', -12.1),
    anchor('art-right-rear-end', 'right', -12.1)
]);

export const artworkPlacementsOverlap = (a, b) => {
    if (a.side !== b.side || a.surface !== 'wall' || b.surface !== 'wall') return false;
    return Math.abs(a.position[1] - b.position[1]) < (a.bounds[1] + b.bounds[1])
        && Math.abs(a.position[2] - b.position[2]) < (a.bounds[2] + b.bounds[2]);
};

const culturalArt = CARRIAGE_ARTWORK_CATALOG.filter(({ kind }) => kind !== 'theme');
const rotate = (items, amount) => items.map((_, index) => items[(index + amount) % items.length]);

export const getCarriageArtworkConfig = (carriageConfig, {
    length = 32,
    lowDetail = false,
    reservedPlacements = []
} = {}) => {
    const segmentIndex = Math.abs(carriageConfig.segmentIndex ?? 0);
    const targetCount = lowDetail ? 2 + (segmentIndex % 2) : 3 + (segmentIndex % 3);
    const display = getCarriageNumberDisplayLayout(length, 3.5, 0.14);
    const context = {
        length,
        door: carriageConfig.doors?.[0] ?? null,
        displayRanges: [{ side: 'right', centerZ: display.position[2], halfZ: display.width / 2 }]
    };
    const availableAnchors = rotate(ANCHORS, segmentIndex * 2).filter((candidate) => (
        isFurnishingPlacementClear(candidate, context)
        && !reservedPlacements.some((item) => artworkPlacementsOverlap(candidate, item))
    ));
    const themeId = CARRIAGE_THEME_ARTWORK_BY_ROOM[carriageConfig.destination?.roomId];
    const selected = [];
    if (themeId) selected.push({ artwork: getCarriageArtworkById(themeId), role: 'theme' });

    for (const artwork of rotate(culturalArt, segmentIndex * 3)) {
        if (selected.length >= targetCount) break;
        if (!selected.some(({ artwork: current }) => current.id === artwork.id)) {
            selected.push({ artwork, role: 'cultural' });
        }
    }

    const items = selected.slice(0, availableAnchors.length).map(({ artwork, role }, index) => Object.freeze({
        ...artwork,
        role,
        placement: availableAnchors[index]
    }));

    return Object.freeze({
        items: Object.freeze(items),
        drawCalls: CARRIAGE_ARTWORK_DRAW_CALL_BUDGET.full
    });
};
