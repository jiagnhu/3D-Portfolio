export const TRAIN_JOURNEY_PHASES = Object.freeze({
    RIDING: 'riding',
    ARRIVING: 'arriving',
    DOOR_OPENING: 'door-opening',
    DOOR_OPEN: 'door-open',
    DISEMBARKING: 'disembarking',
    DESTINATION: 'destination',
    RETURNING: 'returning',
    DEPARTING: 'departing'
});

export const getJourneyIntent = (phase, direction) => {
    if (
        phase === TRAIN_JOURNEY_PHASES.DOOR_OPEN
        && direction === 'forward'
    ) {
        return 'disembark';
    }

    return null;
};

export const getTrainMovementFactor = (phase) => {
    if (phase === TRAIN_JOURNEY_PHASES.RIDING) return 1;
    if (
        phase === TRAIN_JOURNEY_PHASES.ARRIVING
        || phase === TRAIN_JOURNEY_PHASES.DEPARTING
    ) {
        return 0.35;
    }

    return 0;
};

export const isTrainRouteCameraLocked = (phase) => (
    phase !== TRAIN_JOURNEY_PHASES.RIDING
);
