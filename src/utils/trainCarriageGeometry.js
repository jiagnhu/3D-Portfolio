import { TRAIN_DOOR_CENTER_OFFSET } from '../config/trainConfig.js';

const DOOR_GAP_HALF_LENGTH = 3;

const CARRIAGE_NUMBER_DISPLAY = Object.freeze({
    width: 1.9,
    height: 0.68,
    depth: 0.08,
    wallGap: 0.01,
    forwardPillarOffset: 11.5
});

export const getCarriageNumberDisplayLayout = (
    length,
    wallX,
    wallThickness
) => ({
    position: [
        wallX
            - (wallThickness / 2)
            - (CARRIAGE_NUMBER_DISPLAY.depth / 2)
            - CARRIAGE_NUMBER_DISPLAY.wallGap,
        0.16,
        (length / 2) - CARRIAGE_NUMBER_DISPLAY.forwardPillarOffset
    ],
    rotation: [0, -Math.PI / 2, 0],
    width: CARRIAGE_NUMBER_DISPLAY.width,
    height: CARRIAGE_NUMBER_DISPLAY.height,
    depth: CARRIAGE_NUMBER_DISPLAY.depth
});

export const buildWallSections = (side, doors, length) => {
    const sideDoors = doors
        .filter((door) => door.side === side)
        .sort((a, b) => b.relativeZ - a.relativeZ);
    const sections = [];
    let cursor = 0;

    sideDoors.forEach((door) => {
        const doorCenterZ = door.relativeZ + TRAIN_DOOR_CENTER_OFFSET;
        const gapHalfLength = door.gapHalfLength ?? DOOR_GAP_HALF_LENGTH;
        const gapStart = doorCenterZ + gapHalfLength;
        const gapEnd = doorCenterZ - gapHalfLength;

        if (cursor > gapStart) {
            sections.push({
                centerZ: (cursor + gapStart) / 2,
                length: cursor - gapStart
            });
        }

        cursor = gapEnd;
    });

    if (cursor > -length) {
        sections.push({
            centerZ: (cursor - length) / 2,
            length: cursor + length
        });
    }

    return sections;
};

export const TRAIN_CARRIAGE_WINDOW_LENGTH = 4.7;
export const TRAIN_CARRIAGE_WINDOW_HEIGHT = 0.92;

export const getCarriageDoorLocalZ = (door, length) => (
    door
        ? door.relativeZ + (length / 2) + TRAIN_DOOR_CENTER_OFFSET
        : Number.POSITIVE_INFINITY
);

export const getCarriageWindowPositions = ({ length, door }) => {
    const positions = [];
    const doorLocalZ = getCarriageDoorLocalZ(door, length);

    for (let localZ = (length / 2) - 7; localZ > (-length / 2) + 5; localZ -= 9) {
        if (Math.abs(localZ - doorLocalZ) > 3.5) positions.push(localZ);
    }

    return positions;
};

export const getCarriageSeatingBayPositions = ({ length, door = null }) => (
    Array.from(
        { length: Math.floor(length / 9) },
        (_, index) => (length / 2) - 7 - (index * 9)
    ).filter((localZ) => (
        !door || Math.abs(localZ - getCarriageDoorLocalZ(door, length)) > 3.8
    ))
);

export const getCarriageSeatAnchors = ({ length, door = null }) => Object.freeze(
    getCarriageSeatingBayPositions({ length, door }).flatMap((bayZ, bayIndex) => (
        [-1, 1].flatMap((sideDirection) => (
            [-1.25, 0, 1.25].map((seatOffset, seatIndex) => Object.freeze({
                id: `seat-${bayIndex}-${sideDirection < 0 ? 'left' : 'right'}-${seatIndex}`,
                bayId: `bay-${bayIndex}-${sideDirection < 0 ? 'left' : 'right'}`,
                seatIndex,
                side: sideDirection < 0 ? 'left' : 'right',
                category: 'seat',
                surface: 'seat',
                position: Object.freeze([sideDirection * 2.82, -1.12, bayZ + seatOffset]),
                bounds: Object.freeze([0.44, 0.92, 0.46]),
                rotation: Object.freeze([0, 0, 0]),
                scale: Object.freeze([1, 1, 1])
            }))
        ))
    ))
);

const overlaps = (centerA, halfA, centerB, halfB) => (
    Math.abs(centerA - centerB) < (halfA + halfB)
);

const sideFromX = (x) => (x < 0 ? 'left' : x > 0 ? 'right' : 'center');

export const isFurnishingPlacementClear = (placement, {
    length,
    door = null,
    displayRanges = []
}) => {
    const [x, y, z] = placement.position;
    const [halfX, halfY, halfZ] = placement.bounds;
    const side = placement.side ?? sideFromX(x);
    const innerX = Math.max(0, Math.abs(x) - halfX);

    if ((Math.abs(z) + halfZ) > ((length / 2) - 2.5)) return false;
    if (placement.category === 'floor' && innerX < 2.25) return false;
    if ((y - halfY) < 0.6 && innerX < 1.65) return false;

    if (door && side === door.side) {
        const doorLocalZ = getCarriageDoorLocalZ(door, length);
        if (overlaps(z, halfZ, doorLocalZ, 2.1)) return false;
    }

    if (placement.surface === 'wall') {
        const collidesWithWindow = getCarriageWindowPositions({ length, door })
            .some((windowZ) => overlaps(
                z,
                halfZ,
                windowZ,
                TRAIN_CARRIAGE_WINDOW_LENGTH / 2
            ));
        if (collidesWithWindow) return false;

        const collidesWithDisplay = displayRanges.some((display) => (
            display.side === side
            && overlaps(z, halfZ, display.centerZ, display.halfZ)
        ));
        if (collidesWithDisplay) return false;
    }

    return true;
};
