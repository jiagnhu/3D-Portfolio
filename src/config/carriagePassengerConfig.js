import {
    getCarriageNumberDisplayLayout,
    getCarriageSeatAnchors,
    isFurnishingPlacementClear
} from '../utils/trainCarriageGeometry.js';

export const ZODIAC_FAMILIES = Object.freeze([
    'rat', 'ox', 'tiger', 'rabbit', 'dragon', 'snake',
    'horse', 'goat', 'monkey', 'rooster', 'dog', 'pig'
]);

const SEATED_SPRITE_ANCHORS = Object.freeze([
    [[0.47, 0.26], [0.52, 0.26]],
    [[0.52, 0.27], [0.51, 0.27]],
    [[0.45, 0.2], [0.49, 0.2]],
    [[0.48, 0.23], [0.5, 0.23]],
    [[0.49, 0.27], [0.51, 0.23]],
    [[0.54, 0.23], [0.53, 0.25]],
    [[0.53, 0.34], [0.49, 0.33]],
    [[0.52, 0.32], [0.43, 0.34]],
    [[0.51, 0.31], [0.43, 0.31]],
    [[0.55, 0.32], [0.41, 0.32]],
    [[0.53, 0.29], [0.5, 0.28]],
    [[0.5, 0.3], [0.41, 0.28]]
].map((variants) => Object.freeze(
    variants.map((anchor) => Object.freeze(anchor))
)));

const PASSENGER_SPRITE_PROFILES = Object.freeze(ZODIAC_FAMILIES.map((_, zodiacIndex) => {
    const sourceFacing = zodiacIndex < 6 ? 1 : -1;
    return Object.freeze([
        Object.freeze({ sourceFacing, seatAnchor: SEATED_SPRITE_ANCHORS[zodiacIndex][0] }),
        Object.freeze({ sourceFacing, seatAnchor: SEATED_SPRITE_ANCHORS[zodiacIndex][1] }),
        Object.freeze({ sourceFacing, seatAnchor: null })
    ]);
}));

export const getPassengerSpriteProfile = (zodiacIndex, variant) => (
    PASSENGER_SPRITE_PROFILES[zodiacIndex][variant]
);

export const CARRIAGE_PASSENGER_DRAW_CALL_BUDGET = Object.freeze({ full: 6, low: 2 });

const AGE_GROUPS = Object.freeze(['young-adult', 'adult', 'elder']);
const PRESENTATIONS = Object.freeze(['feminine', 'masculine', 'neutral']);
const BUILDS = Object.freeze(['small', 'medium', 'broad']);
const GENERIC_OUTFITS = Object.freeze(['casual', 'business', 'student', 'traveller', 'workwear', 'layered-coat']);
const POSES = Object.freeze(['reading', 'sleeping', 'window-gaze', 'holding-luggage', 'notebook', 'resting']);
const THEME_OUTFITS = Object.freeze({
    gallery: Object.freeze(['artist-jacket', 'camera-vest', 'print-reviewer']),
    studio: Object.freeze(['engineer-jacket', 'tool-bag', 'systems-notebook']),
    about: Object.freeze(['travel-coat', 'tagged-luggage', 'journal-reader']),
    contact: Object.freeze(['mail-satchel', 'radio-operator', 'dispatch-coat'])
});

const mulberry32 = (seed) => () => {
    let value = seed += 0x6D2B79F5;
    value = Math.imul(value ^ (value >>> 15), value | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
};

const rotate = (items, amount) => items.map((_, index) => items[(index + amount) % items.length]);
const clamp = (value, minimum, maximum) => Math.min(maximum, Math.max(minimum, value));

export const passengerPlacementOverlaps = (a, b) => (
    Math.abs(a.position[0] - b.position[0]) < (a.bounds[0] + b.bounds[0])
    && Math.abs(a.position[2] - b.position[2]) < (a.bounds[2] + b.bounds[2])
);

const shuffled = (items, random) => {
    const result = [...items];
    for (let index = result.length - 1; index > 0; index -= 1) {
        const target = Math.floor(random() * (index + 1));
        [result[index], result[target]] = [result[target], result[index]];
    }
    return result;
};

export const getPassengerSpriteAtlasRect = (zodiacIndex, variant) => {
    const index = (zodiacIndex * 3) + variant;
    return Object.freeze([
        (index % 6) / 6,
        1 - ((Math.floor(index / 6) + 1) / 6),
        1 / 6,
        1 / 6
    ]);
};

const getStandingAnchors = ({ length, door, reservedPlacements }) => {
    const display = getCarriageNumberDisplayLayout(length, 3.5, 0.14);
    const context = {
        length,
        door,
        displayRanges: [{
            side: 'right',
            centerZ: display.position[2],
            halfZ: display.width / 2
        }]
    };
    return [
        { id: 'standing-left-forward', side: 'left', position: [-2.88, -1.65, 4.2] },
        { id: 'standing-right-forward', side: 'right', position: [2.88, -1.65, 4.2] },
        { id: 'standing-left-rear', side: 'left', position: [-2.88, -1.65, -4.2] },
        { id: 'standing-right-rear', side: 'right', position: [2.88, -1.65, -4.2] }
    ].map((item) => Object.freeze({
        ...item,
        bayId: null,
        seatIndex: null,
        posture: 'standing',
        category: 'floor',
        surface: 'floor',
        bounds: Object.freeze([0.58, 1.55, 0.52]),
        rotation: Object.freeze([0, 0, 0]),
        scale: Object.freeze([1, 1, 1]),
        position: Object.freeze(item.position)
    })).filter((anchor) => (
        isFurnishingPlacementClear(anchor, context)
        && !reservedPlacements.some((item) => passengerPlacementOverlaps(anchor, item))
    ));
};

export const getCarriagePassengerConfig = (carriageConfig, {
    length = 32,
    lowDetail = false,
    reservedPlacements = [],
    standingClearancePlacements = []
} = {}) => {
    const segmentIndex = Math.abs(carriageConfig.segmentIndex ?? 0);
    const random = mulberry32((segmentIndex + 1) * 0x9E3779B1);
    const door = carriageConfig.doors?.[0] ?? null;
    let anchors = shuffled(getCarriageSeatAnchors({
        length,
        door
    }).filter((seat) => !reservedPlacements.some((item) => passengerPlacementOverlaps(seat, item))), random);
    const requestedCount = lowDetail ? 4 + (segmentIndex % 3) : 8 + (segmentIndex % 5);
    const densityStandingCount = Math.max(0, requestedCount - anchors.length);
    const serviceStandingCount = !lowDetail && segmentIndex % 4 === 1 ? 2 : 0;
    const requestedStandingCount = lowDetail
        ? 0
        : Math.min(2, Math.max(densityStandingCount, serviceStandingCount));
    const standingAnchors = shuffled(getStandingAnchors({
        length,
        door,
        reservedPlacements: standingClearancePlacements
    }), random).slice(0, requestedStandingCount);
    const passengerCount = Math.min(requestedCount, anchors.length + standingAnchors.length);
    const needsAdjacentScene = !lowDetail && (
        segmentIndex % 2 === 1
        || (passengerCount >= 10 && segmentIndex % 3 === 0)
    );
    if (needsAdjacentScene && passengerCount >= 2) {
        let pair = null;
        for (let first = 0; first < anchors.length && !pair; first += 1) {
            const second = anchors.findIndex((anchor, index) => (
                index > first
                && anchor.bayId === anchors[first].bayId
                && Math.abs(anchor.seatIndex - anchors[first].seatIndex) === 1
            ));
            if (second > first) pair = [first, second];
        }
        if (pair) {
            anchors = [
                anchors[pair[0]],
                anchors[pair[1]],
                ...anchors.filter((_, index) => index !== pair[0] && index !== pair[1])
            ];
        }
    }
    anchors = [
        ...anchors.slice(0, passengerCount - standingAnchors.length),
        ...standingAnchors
    ];
    const roomId = carriageConfig.destination?.roomId ?? null;
    const themeCount = roomId
        ? clamp(Math.round(passengerCount * 0.3), lowDetail ? 1 : 2, lowDetail ? 2 : 4)
        : 0;
    const zodiacOrder = rotate(ZODIAC_FAMILIES, segmentIndex * 5);
    const characters = [];

    for (let index = 0; index < passengerCount; index += 1) {
        const zodiacIndex = ZODIAC_FAMILIES.indexOf(zodiacOrder[index % zodiacOrder.length]);
        const themeLinked = index < themeCount;
        const themeOutfits = THEME_OUTFITS[roomId] ?? GENERIC_OUTFITS;
        const spriteVariant = anchors[index].posture === 'standing'
            ? 2
            : (index + segmentIndex) % 2;
        characters.push({
            id: `passenger-${segmentIndex}-${index}`,
            zodiac: ZODIAC_FAMILIES[zodiacIndex],
            zodiacIndex,
            age: AGE_GROUPS[(index + segmentIndex) % AGE_GROUPS.length],
            presentation: PRESENTATIONS[(index + (segmentIndex * 2)) % PRESENTATIONS.length],
            build: BUILDS[(index + segmentIndex) % BUILDS.length],
            outfit: themeLinked
                ? themeOutfits[index % themeOutfits.length]
                : GENERIC_OUTFITS[(index + segmentIndex) % GENERIC_OUTFITS.length],
            pose: anchors[index].posture === 'standing'
                ? 'waiting'
                : POSES[(index + (segmentIndex * 3)) % POSES.length],
            prop: ['book', 'bag', 'bottle', 'ticket', null][(index + segmentIndex) % 5],
            themeLinked,
            animated: !lowDetail && index === passengerCount - 1,
            anchor: anchors[index],
            spriteVariant,
            spriteAtlasRect: getPassengerSpriteAtlasRect(zodiacIndex, spriteVariant),
            spriteProfile: getPassengerSpriteProfile(zodiacIndex, spriteVariant)
        });
    }

    if (!lowDetail && characters.length >= 10 && segmentIndex % 3 === 0) {
        const companionIndex = characters.findIndex((person, index) => (
            index > 0
            && person.anchor.bayId === characters[0].anchor.bayId
            && Math.abs(person.anchor.seatIndex - characters[0].anchor.seatIndex) === 1
        ));
        if (companionIndex > 0 && companionIndex !== 1) {
            const secondAnchor = characters[1].anchor;
            characters[1] = { ...characters[1], anchor: characters[companionIndex].anchor };
            characters[companionIndex] = { ...characters[companionIndex], anchor: secondAnchor };
        }
        const adult = { ...characters[0], age: 'adult', pose: 'caring-companion', animated: false };
        const child = {
            ...characters[1],
            age: 'child',
            pose: 'travelling-companion',
            animated: false
        };
        if (
            child.anchor.bayId === adult.anchor.bayId
            && Math.abs(child.anchor.seatIndex - adult.anchor.seatIndex) === 1
        ) {
            characters[0] = adult;
            characters[1] = child;
        }
    }

    if (!lowDetail && segmentIndex % 2 === 1) {
        let conversationPair = null;
        for (let first = 0; first < characters.length && !conversationPair; first += 1) {
            if (characters[first].age === 'child' || characters[first].pose === 'caring-companion') continue;
            const second = characters.findIndex((person, index) => (
                index > first
                && person.age !== 'child'
                && person.pose !== 'caring-companion'
                && person.anchor.bayId === characters[first].anchor.bayId
                && Math.abs(person.anchor.seatIndex - characters[first].anchor.seatIndex) === 1
            ));
            if (second > first) conversationPair = [first, second];
        }
        if (conversationPair) {
            const [first, second] = conversationPair;
            characters[first] = { ...characters[first], pose: 'conversation', animated: false };
            characters[second] = { ...characters[second], pose: 'conversation', animated: false };
        }
    }

    const frozen = Object.freeze(characters.map((person) => Object.freeze(person)));
    return Object.freeze({
        characters: frozen,
        staticCharacters: Object.freeze(frozen.filter(({ animated }) => !animated)),
        animatedCharacters: Object.freeze(frozen.filter(({ animated }) => animated)),
        drawCalls: lowDetail
            ? CARRIAGE_PASSENGER_DRAW_CALL_BUDGET.low
            : CARRIAGE_PASSENGER_DRAW_CALL_BUDGET.full
    });
};
