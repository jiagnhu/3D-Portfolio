import {
    getCarriageDoorLocalZ,
    getCarriageSeatAnchors
} from '../utils/trainCarriageGeometry.js';

export const ZODIAC_FAMILIES = Object.freeze([
    'rat', 'ox', 'tiger', 'rabbit', 'dragon', 'snake',
    'horse', 'goat', 'monkey', 'rooster', 'dog', 'pig'
]);

export const ZODIAC_TIERS = Object.freeze(['human', 'earth', 'heaven']);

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
    const sourceFacing = 1;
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

const freezeStandingAnchor = (item) => Object.freeze({
    ...item,
    bayId: null,
    seatIndex: null,
    posture: 'standing',
    category: 'floor',
    surface: 'floor',
    bounds: Object.freeze([0.52, 1.55, 0.46]),
    rotation: Object.freeze([0, 0, 0]),
    scale: Object.freeze([1, 1, 1]),
    position: Object.freeze(item.position)
});

const getStandingAnchors = ({ length, door, reservedPlacements, random }) => {
    const doorZ = getCarriageDoorLocalZ(door, length);
    const interactionPairs = [-12, -8, -4.4, 4.4, 8, 12].map((z, pairIndex) => (
        [-1, 1].map((direction) => freezeStandingAnchor({
            id: `aisle-${pairIndex}-${direction < 0 ? 'left' : 'right'}`,
            side: direction < 0 ? 'left' : 'right',
            zone: 'aisle',
            interactionId: `aisle-ritual-${pairIndex}`,
            interactionRole: direction < 0 ? 'challenger' : 'judge',
            position: [direction * 0.95, -1.65, z]
        }))
    )).filter((pair) => pair.every((anchor) => (
        (Math.abs(anchor.position[2]) + anchor.bounds[2]) <= ((length / 2) - 2.5)
        && (!door || Math.abs(anchor.position[2] - doorZ) > 3.2)
        && !reservedPlacements.some((item) => passengerPlacementOverlaps(anchor, item))
    )));

    return Object.freeze(shuffled(interactionPairs, random));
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
    }).filter((seat) => !reservedPlacements.some((item) => passengerPlacementOverlaps(seat, item)))
        .map((seat) => Object.freeze({ ...seat, posture: 'seated' })), random);
    const requestedCount = lowDetail
        ? 8 + ((segmentIndex % 3) * 2)
        : 16 + ((segmentIndex % 5) * 2);
    const standingInteractionPairs = getStandingAnchors({
        length,
        door,
        reservedPlacements: standingClearancePlacements,
        random
    });
    const requestedStandingCount = lowDetail
        ? 0
        : Math.max(4, requestedCount - anchors.length);
    const standingPairCount = Math.min(
        Math.ceil(requestedStandingCount / 2),
        standingInteractionPairs.length
    );
    const standingAnchors = standingInteractionPairs
        .slice(0, standingPairCount)
        .flat();
    const passengerCount = Math.min(requestedCount, anchors.length + standingAnchors.length);
    if (!lowDetail && passengerCount >= 2) {
        let pair = null;
        for (let first = 0; first < anchors.length && !pair; first += 1) {
            const second = anchors.findIndex((anchor, index) => (
                index > first
                && anchor.side !== anchors[first].side
                && anchor.seatIndex === anchors[first].seatIndex
                && anchor.position[2] === anchors[first].position[2]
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
        const tier = anchors[index].posture === 'standing'
            ? 'heaven'
            : ZODIAC_TIERS[(index + segmentIndex) % 2];
        const spriteVariant = ZODIAC_TIERS.indexOf(tier);
        characters.push({
            id: `passenger-${segmentIndex}-${index}`,
            zodiac: ZODIAC_FAMILIES[zodiacIndex],
            zodiacIndex,
            tier,
            age: AGE_GROUPS[(index + segmentIndex) % AGE_GROUPS.length],
            presentation: PRESENTATIONS[(index + (segmentIndex * 2)) % PRESENTATIONS.length],
            build: BUILDS[(index + segmentIndex) % BUILDS.length],
            outfit: themeLinked
                ? themeOutfits[index % themeOutfits.length]
                : GENERIC_OUTFITS[(index + segmentIndex) % GENERIC_OUTFITS.length],
            pose: anchors[index].posture === 'standing'
                ? (anchors[index].interactionRole ?? 'waiting')
                : POSES[(index + (segmentIndex * 3)) % POSES.length],
            prop: ['book', 'bag', 'bottle', 'ticket', null][(index + segmentIndex) % 5],
            themeLinked,
            interactionId: anchors[index].interactionId ?? null,
            interactionRole: anchors[index].interactionRole ?? null,
            animated: false,
            anchor: anchors[index],
            spriteVariant,
            spriteAtlasRect: getPassengerSpriteAtlasRect(zodiacIndex, spriteVariant),
            spriteProfile: getPassengerSpriteProfile(zodiacIndex, spriteVariant)
        });
    }

    if (!lowDetail && characters.length >= 2) {
        const first = characters[0];
        const second = characters[1];
        if (
            first.anchor.posture === 'seated'
            && second.anchor.posture === 'seated'
            && first.anchor.side !== second.anchor.side
            && first.anchor.position[2] === second.anchor.position[2]
        ) {
            const interactionId = `cross-aisle-exchange-${segmentIndex}`;
            characters[0] = {
                ...first,
                pose: 'offering-token',
                interactionId,
                interactionRole: 'initiator',
                animated: false
            };
            characters[1] = {
                ...second,
                pose: 'receiving-token',
                interactionId,
                interactionRole: 'observer',
                animated: false
            };
        }
    }

    if (!lowDetail && characters.length >= 10 && segmentIndex % 3 === 0) {
        let companionPair = null;
        for (let first = 0; first < characters.length && !companionPair; first += 1) {
            if (characters[first].interactionId) continue;
            const second = characters.findIndex((person, index) => (
                index > first
                && !person.interactionId
                && person.anchor.bayId === characters[first].anchor.bayId
                && Math.abs(person.anchor.seatIndex - characters[first].anchor.seatIndex) === 1
            ));
            if (second > first) companionPair = [first, second];
        }
        if (companionPair) {
            const [adultIndex, childIndex] = companionPair;
            const interactionId = `travelling-companions-${segmentIndex}`;
            characters[adultIndex] = {
                ...characters[adultIndex],
                age: 'adult',
                pose: 'caring-companion',
                interactionId,
                interactionRole: 'guardian',
                animated: false
            };
            characters[childIndex] = {
                ...characters[childIndex],
                age: 'child',
                pose: 'travelling-companion',
                interactionId,
                interactionRole: 'ward',
                animated: false
            };
        }
    }

    if (!lowDetail && segmentIndex % 2 === 1) {
        let conversationPair = null;
        for (let first = 0; first < characters.length && !conversationPair; first += 1) {
            if (characters[first].interactionId) continue;
            const second = characters.findIndex((person, index) => (
                index > first
                && !person.interactionId
                && person.anchor.bayId === characters[first].anchor.bayId
                && Math.abs(person.anchor.seatIndex - characters[first].anchor.seatIndex) === 1
            ));
            if (second > first) conversationPair = [first, second];
        }
        if (conversationPair) {
            const [first, second] = conversationPair;
            const interactionId = `bench-whisper-${segmentIndex}`;
            characters[first] = {
                ...characters[first],
                pose: 'conversation',
                interactionId,
                interactionRole: 'speaker',
                animated: false
            };
            characters[second] = {
                ...characters[second],
                pose: 'conversation',
                interactionId,
                interactionRole: 'listener',
                animated: false
            };
        }
    }

    if (!lowDetail) {
        let animatedIndex = characters.findIndex((person) => (
            !person.interactionId && person.anchor.posture === 'seated'
        ));
        if (animatedIndex < 0) {
            animatedIndex = characters.findIndex(({ anchor }) => anchor.posture === 'seated');
        }
        if (animatedIndex >= 0) {
            characters[animatedIndex] = {
                ...characters[animatedIndex],
                animated: true
            };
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
