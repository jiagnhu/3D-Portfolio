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
