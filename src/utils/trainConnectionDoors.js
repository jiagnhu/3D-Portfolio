import {
    TRAIN_SEGMENT_LENGTH,
    getTrainSegmentZOffset
} from '../config/trainConfig.js';

export const CONNECTION_DOOR_LOCAL_OFFSET = 0.35;
export const CONNECTION_GATE_DISTANCE = 3.2;
export const CONNECTION_INTERACTION_DISTANCE = 4.2;

export const getConnectionDoorId = (segmentIndex) => (
    `connection-${segmentIndex}-${segmentIndex + 1}`
);

export const getConnectionDoorWorldZ = (segmentIndex) => (
    getTrainSegmentZOffset(segmentIndex)
    - TRAIN_SEGMENT_LENGTH
    + CONNECTION_DOOR_LOCAL_OFFSET
);

export const getConnectionGateZ = (segmentIndex) => (
    getConnectionDoorWorldZ(segmentIndex) + CONNECTION_GATE_DISTANCE
);

export const isConnectionDoorNear = (cameraZ, segmentIndex) => (
    Math.abs(cameraZ - getConnectionDoorWorldZ(segmentIndex))
    <= CONNECTION_INTERACTION_DISTANCE
);

export const constrainTrainCameraZ = ({
    currentZ,
    proposedZ,
    openConnectionIds = []
}) => {
    if (proposedZ >= currentZ) return proposedZ;

    const openIds = openConnectionIds instanceof Set
        ? openConnectionIds
        : new Set(openConnectionIds);
    const lastPotentialSegment = Math.max(
        0,
        Math.ceil((10 - proposedZ) / TRAIN_SEGMENT_LENGTH)
    );
    const crossedClosedGates = [];

    for (let segmentIndex = 0; segmentIndex <= lastPotentialSegment; segmentIndex += 1) {
        const gateZ = getConnectionGateZ(segmentIndex);
        const doorId = getConnectionDoorId(segmentIndex);

        if (
            !openIds.has(doorId)
            && currentZ >= gateZ
            && proposedZ < gateZ
        ) {
            crossedClosedGates.push(gateZ);
        }
    }

    return crossedClosedGates.length > 0
        ? Math.max(...crossedClosedGates)
        : proposedZ;
};
