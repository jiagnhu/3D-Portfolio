import {
    getCarriageNumberDisplayLayout,
    isFurnishingPlacementClear
} from '../utils/trainCarriageGeometry.js';
import {
    PORTFOLIO_EDUCATION,
    PORTFOLIO_EXPERIENCE
} from './portfolioContent.js';

export const CARRIAGE_FURNISHING_THEME_BY_ROOM = Object.freeze({
    gallery: 'gallery-archive',
    studio: 'studio-engineering',
    about: 'about-journey',
    contact: 'contact-communications'
});

export const CARRIAGE_FURNISHING_DRAW_CALL_BUDGET = Object.freeze({
    full: 12,
    low: 6
});

export const CARRIAGE_FURNISHING_INSTANCE_BUDGET = Object.freeze({
    full: 72,
    low: 40
});

const freezePlacement = (item) => {
    const rotation = Object.freeze(item.rotation ?? [0, 0, 0]);
    const scale = Object.freeze(item.scale ?? [1, 1, 1]);
    return Object.freeze({
        ...item,
        fullOnly: item.fullOnly ?? false,
        position: Object.freeze(item.position),
        bounds: Object.freeze(item.bounds),
        rotation,
        scale
    });
};

const SHARED_PLACEMENTS = Object.freeze([
    freezePlacement({ id: 'rack-lf', kind: 'rack', category: 'overhead', side: 'left', surface: 'interior', position: [-2.86, 0.82, 7.8], bounds: [0.38, 0.2, 2.6], scale: [0.76, 0.12, 5.2] }),
    freezePlacement({ id: 'rack-lr', kind: 'rack', category: 'overhead', side: 'left', surface: 'interior', position: [-2.86, 0.82, -7.8], bounds: [0.38, 0.2, 2.6], scale: [0.76, 0.12, 5.2] }),
    freezePlacement({ id: 'rack-rf', kind: 'rack', category: 'overhead', side: 'right', surface: 'interior', position: [2.86, 0.82, 7.8], bounds: [0.38, 0.2, 2.6], scale: [0.76, 0.12, 5.2] }),
    freezePlacement({ id: 'rack-rr', kind: 'rack', category: 'overhead', side: 'right', surface: 'interior', position: [2.86, 0.82, -7.8], bounds: [0.38, 0.2, 2.6], scale: [0.76, 0.12, 5.2] }),
    freezePlacement({ id: 'straps-left', kind: 'strap-row', category: 'overhead', side: 'left', surface: 'ceiling', position: [-1.92, 0.92, 7.5], bounds: [0.16, 0.25, 3.5] }),
    freezePlacement({ id: 'straps-right', kind: 'strap-row', category: 'overhead', side: 'right', surface: 'ceiling', position: [1.92, 0.92, -7.5], bounds: [0.16, 0.25, 3.5], fullOnly: true }),
    freezePlacement({ id: 'vent-forward', kind: 'vent', category: 'overhead', side: 'center', surface: 'ceiling', position: [0, 1.46, 7], bounds: [0.65, 0.08, 0.45], scale: [1.3, 0.12, 0.9] }),
    freezePlacement({ id: 'vent-center', kind: 'vent', category: 'overhead', side: 'center', surface: 'ceiling', position: [0, 1.46, 0], bounds: [0.65, 0.08, 0.45], scale: [1.3, 0.12, 0.9], fullOnly: true }),
    freezePlacement({ id: 'vent-rear', kind: 'vent', category: 'overhead', side: 'center', surface: 'ceiling', position: [0, 1.46, -7], bounds: [0.65, 0.08, 0.45], scale: [1.3, 0.12, 0.9] }),
    freezePlacement({ id: 'conduit-left', kind: 'cable-conduit', category: 'overhead', side: 'left', surface: 'interior', position: [-3.05, 1.12, 0], bounds: [0.06, 0.06, 2.5], scale: [0.12, 0.12, 5], fullOnly: true }),
    freezePlacement({ id: 'conduit-right', kind: 'cable-conduit', category: 'overhead', side: 'right', surface: 'interior', position: [3.05, 1.12, 0], bounds: [0.06, 0.06, 2.5], scale: [0.12, 0.12, 5], fullOnly: true }),
    freezePlacement({ id: 'route-diagram', kind: 'route-map', category: 'wall', side: 'left', surface: 'wall', position: [-3.38, 0.18, 5], bounds: [0.08, 0.42, 0.72], rotation: [0, Math.PI / 2, 0], scale: [1.44, 0.84, 0.08] }),
    freezePlacement({ id: 'warning-plate', kind: 'warning-label', category: 'wall', side: 'right', surface: 'wall', position: [3.38, 0.52, 2.8], bounds: [0.08, 0.22, 0.25], rotation: [0, -Math.PI / 2, 0], scale: [0.5, 0.44, 0.08], fullOnly: true }),
    freezePlacement({ id: 'emergency-case', kind: 'emergency-case', category: 'wall', side: 'right', surface: 'wall', position: [3.38, -0.2, -5], bounds: [0.08, 0.48, 0.55], rotation: [0, -Math.PI / 2, 0], scale: [1.1, 0.96, 0.08] }),
    freezePlacement({ id: 'utility-panel', kind: 'utility-panel', category: 'wall', side: 'left', surface: 'wall', position: [-3.38, -0.22, -5], bounds: [0.08, 0.5, 0.58], rotation: [0, Math.PI / 2, 0], scale: [1.16, 1, 0.08] }),
    freezePlacement({ id: 'speaker', kind: 'speaker', category: 'wall', side: 'right', surface: 'wall', position: [3.38, 0.76, -5], bounds: [0.08, 0.2, 0.28], rotation: [0, -Math.PI / 2, 0], scale: [0.56, 0.4, 0.08], fullOnly: true }),
    freezePlacement({ id: 'radiator-left', kind: 'radiator', category: 'seat', side: 'left', surface: 'seat', position: [-3.12, -1.34, 0], bounds: [0.15, 0.22, 1.1], scale: [0.3, 0.44, 2.2] }),
    freezePlacement({ id: 'radiator-right', kind: 'radiator', category: 'seat', side: 'right', surface: 'seat', position: [3.12, -1.34, 0], bounds: [0.15, 0.22, 1.1], scale: [0.3, 0.44, 2.2] }),
    freezePlacement({ id: 'seat-support-lf', kind: 'seat-support', category: 'seat', side: 'left', surface: 'seat', position: [-2.82, -1.48, 7.2], bounds: [0.08, 0.28, 0.08], scale: [0.16, 0.56, 0.16] }),
    freezePlacement({ id: 'seat-support-lr', kind: 'seat-support', category: 'seat', side: 'left', surface: 'seat', position: [-2.82, -1.48, -7.2], bounds: [0.08, 0.28, 0.08], scale: [0.16, 0.56, 0.16] }),
    freezePlacement({ id: 'seat-support-rf', kind: 'seat-support', category: 'seat', side: 'right', surface: 'seat', position: [2.82, -1.48, 7.2], bounds: [0.08, 0.28, 0.08], scale: [0.16, 0.56, 0.16] }),
    freezePlacement({ id: 'seat-support-rr', kind: 'seat-support', category: 'seat', side: 'right', surface: 'seat', position: [2.82, -1.48, -7.2], bounds: [0.08, 0.28, 0.08], scale: [0.16, 0.56, 0.16] }),
    freezePlacement({ id: 'seat-divider-lf', kind: 'seat-divider', category: 'seat', side: 'left', surface: 'seat', position: [-2.82, -1.08, 8.4], bounds: [0.04, 0.2, 0.04], scale: [0.08, 0.4, 0.08] }),
    freezePlacement({ id: 'seat-divider-lr', kind: 'seat-divider', category: 'seat', side: 'left', surface: 'seat', position: [-2.82, -1.08, -8.4], bounds: [0.04, 0.2, 0.04], scale: [0.08, 0.4, 0.08] }),
    freezePlacement({ id: 'seat-divider-rf', kind: 'seat-divider', category: 'seat', side: 'right', surface: 'seat', position: [2.82, -1.08, 8.4], bounds: [0.04, 0.2, 0.04], scale: [0.08, 0.4, 0.08] }),
    freezePlacement({ id: 'seat-divider-rr', kind: 'seat-divider', category: 'seat', side: 'right', surface: 'seat', position: [2.82, -1.08, -8.4], bounds: [0.04, 0.2, 0.04], scale: [0.08, 0.4, 0.08] })
]);

const TRACE_PLACEMENTS = Object.freeze([
    freezePlacement({ id: 'case-left', kind: 'suitcase', category: 'seat', side: 'left', surface: 'seat', position: [-2.82, -0.92, 8.2], bounds: [0.34, 0.3, 0.48], scale: [0.68, 0.6, 0.96], fullOnly: true }),
    freezePlacement({ id: 'paper-right', kind: 'newspaper', category: 'seat', side: 'right', surface: 'seat', position: [2.82, -1.12, -8.4], bounds: [0.28, 0.02, 0.4], rotation: [0, 0.16, 0], scale: [0.56, 0.04, 0.8], fullOnly: true }),
    freezePlacement({ id: 'flask-left', kind: 'flask', category: 'seat', side: 'left', surface: 'seat', position: [-2.82, -1, -8.1], bounds: [0.12, 0.28, 0.12], scale: [0.24, 0.56, 0.24], fullOnly: true }),
    freezePlacement({ id: 'repair-tag', kind: 'repair-tag', category: 'overhead', side: 'right', surface: 'interior', position: [2.55, 0.78, 10.5], bounds: [0.18, 0.02, 0.25], scale: [0.36, 0.04, 0.5], fullOnly: true }),
    freezePlacement({ id: 'leak-patch', kind: 'leak-patch', category: 'overhead', side: 'right', surface: 'ceiling', position: [2.4, 1.4, -2.8], bounds: [0.22, 0.03, 0.3], rotation: [0, 0.08, 0], scale: [0.44, 0.06, 0.6], fullOnly: true })
]);

const TRACE_VARIANTS = Object.freeze([
    Object.freeze([0, 1, 3]),
    Object.freeze([1, 2, 4]),
    Object.freeze([0, 2, 3, 4]),
    Object.freeze([0, 1, 2, 3, 4])
]);

const themePart = (id, position, scale) => Object.freeze({
    id,
    position: Object.freeze(position),
    rotation: Object.freeze([0, 0, 0]),
    scale: Object.freeze(scale)
});

const THEME_DEFINITIONS = Object.freeze({
    'gallery-archive': Object.freeze({
        label: 'ARCHIVE / PROOFS',
        detail: 'SELECTED WORK / FOUR RECORDS',
        parts: Object.freeze([
            themePart('proof-panel', [0, 0.42, 0.08], [1.8, 1.25, 0.12]),
            themePart('archive-drawers', [0, -0.48, 0.22], [1.65, 0.72, 0.42]),
            themePart('print-case', [0.68, -0.98, 0.36], [0.7, 0.32, 0.65]),
            themePart('clip-rail', [-0.05, 0.78, 0.2], [1.5, 0.08, 0.08]),
            themePart('print-envelope-a', [-0.45, 0.2, 0.24], [0.42, 0.5, 0.04]),
            themePart('print-envelope-b', [0.35, 0.12, 0.24], [0.48, 0.58, 0.04])
        ])
    }),
    'studio-engineering': Object.freeze({
        label: 'SYSTEMS / MAINTENANCE',
        detail: 'WORKFLOWS / SYSTEMS / DELIVERY',
        parts: Object.freeze([
            themePart('diagnostic-terminal', [0, 0.2, 0.2], [1.7, 1.35, 0.36]),
            themePart('tool-drawer', [0.5, -0.7, 0.28], [0.72, 0.55, 0.56]),
            themePart('cable-reel', [-0.62, -0.75, 0.3], [0.5, 0.5, 0.28]),
            themePart('wiring-diagram', [0.15, 0.36, 0.4], [1.1, 0.7, 0.04]),
            themePart('removed-panel', [-0.62, -0.28, 0.34], [0.46, 0.62, 0.08]),
            themePart('inspection-log', [0.62, 0.55, 0.42], [0.34, 0.48, 0.04])
        ])
    }),
    'about-journey': Object.freeze({
        label: 'ROUTE / JOURNEY',
        detail: `${PORTFOLIO_EDUCATION[0].period} / ${PORTFOLIO_EXPERIENCE[0].period}`,
        parts: Object.freeze([
            themePart('route-timeline', [0, 0.45, 0.08], [1.9, 1.15, 0.12]),
            themePart('travel-case-large', [0.45, -0.76, 0.34], [0.82, 0.6, 0.62]),
            themePart('travel-case-small', [-0.52, -0.93, 0.3], [0.64, 0.38, 0.48]),
            themePart('city-marker-a', [-0.55, 0.4, 0.24], [0.18, 0.18, 0.04]),
            themePart('city-marker-b', [0.42, 0.08, 0.24], [0.18, 0.18, 0.04]),
            themePart('travel-journal', [0.05, -0.42, 0.46], [0.5, 0.08, 0.7])
        ])
    }),
    'contact-communications': Object.freeze({
        label: 'SIGNALS / MAIL',
        detail: 'EMAIL / UPWORK / LINKEDIN',
        parts: Object.freeze([
            themePart('radio-console', [0, 0.18, 0.2], [1.7, 1.25, 0.36]),
            themePart('mail-slots', [0.46, -0.62, 0.28], [0.72, 0.62, 0.48]),
            themePart('telephone', [-0.64, -0.45, 0.34], [0.62, 0.24, 0.28]),
            themePart('dispatch-log', [0.48, 0.46, 0.42], [0.42, 0.54, 0.04]),
            themePart('waiting-envelope-a', [-0.36, -0.86, 0.48], [0.44, 0.08, 0.3]),
            themePart('wiring-board', [-0.5, 0.42, 0.4], [0.5, 0.65, 0.04])
        ])
    })
});

const createTheme = (carriageConfig) => {
    const destination = carriageConfig.destination;
    const kind = CARRIAGE_FURNISHING_THEME_BY_ROOM[destination?.roomId];
    if (!kind) return null;
    const definition = THEME_DEFINITIONS[kind];

    const side = destination.side === 'left' ? 'right' : 'left';
    const direction = side === 'left' ? -1 : 1;
    return Object.freeze({
        id: `${kind}-zone`,
        kind,
        placement: freezePlacement({
            id: `${kind}-anchor`,
            kind: 'theme-zone',
            category: 'wall',
            side,
            surface: 'wall',
            position: [direction * 3.22, -0.22, -5],
            bounds: [0.85, 1.15, 1.15],
            rotation: [0, direction > 0 ? -Math.PI / 2 : Math.PI / 2, 0]
        }),
        parts: definition.parts,
        label: definition.label,
        detail: definition.detail
    });
};

export const estimateCarriageFurnishingInstances = (furnishing, lowDetail) => {
    const shared = furnishing.shared.reduce((total, item) => {
        if (item.kind === 'rack') return total + 4;
        if (item.kind === 'strap-row') return total + 8;
        return total + 1;
    }, 0);
    const themeParts = furnishing.theme
        ? (lowDetail ? 1 : furnishing.theme.parts.length)
        : 0;
    const themeText = furnishing.theme ? (lowDetail ? 1 : 2) : 0;

    return shared + furnishing.traces.length + themeParts + themeText;
};

export const getCarriageFurnishingConfig = (carriageConfig, {
    length = 32,
    lowDetail = false
} = {}) => {
    const door = carriageConfig.doors?.[0] ?? null;
    const display = getCarriageNumberDisplayLayout(length, 3.5, 0.14);
    const displayRanges = [{
        side: 'right',
        centerZ: display.position[2],
        halfZ: display.width / 2
    }];
    const context = { length, door, displayRanges };
    const keep = (item) => (
        (!lowDetail || !item.fullOnly)
        && isFurnishingPlacementClear(item, context)
    );
    const theme = createTheme(carriageConfig);
    const variant = TRACE_VARIANTS[
        Math.abs(carriageConfig.segmentIndex ?? 0) % TRACE_VARIANTS.length
    ];
    const traces = variant.map((index) => TRACE_PLACEMENTS[index]);

    return Object.freeze({
        shared: Object.freeze(SHARED_PLACEMENTS.filter(keep)),
        traces: Object.freeze(lowDetail ? [] : traces.filter(keep)),
        theme: theme && isFurnishingPlacementClear(theme.placement, context)
            ? theme
            : null
    });
};
