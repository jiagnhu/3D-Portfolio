const clamp = (value, minimum, maximum) => (
    Math.max(minimum, Math.min(maximum, value))
);

const damp = (current, target, smoothing, delta) => (
    target + ((current - target) * Math.exp(-smoothing * delta))
);

export const TRAIN_WINDOW_LAYER_SPEEDS = Object.freeze({
    near: 5.6,
    mid: 2.7,
    far: 1.15
});

export const TRAIN_WINDOW_TRAVEL_PERIOD = 251;

const wrapTravel = (value) => (
    ((value % TRAIN_WINDOW_TRAVEL_PERIOD) + TRAIN_WINDOW_TRAVEL_PERIOD)
    % TRAIN_WINDOW_TRAVEL_PERIOD
);

export const createTrainWindowMotionState = (movementFactor = 1) => {
    const speed = clamp(movementFactor, 0, 1);

    return {
        speed,
        nearTravel: 0,
        midTravel: 0,
        farTravel: 0,
        curveDrift: 0,
        stationBlend: speed <= 0.08 ? 1 : 0
    };
};

export const stepTrainWindowMotion = (state, {
    delta,
    elapsedTime,
    movementFactor
}) => {
    const frameDelta = clamp(delta, 0, 1 / 20);
    const targetSpeed = clamp(movementFactor, 0, 1);
    const targetStationBlend = targetSpeed <= 0.08 ? 1 : 0;

    state.speed = damp(state.speed, targetSpeed, 2.1, frameDelta);
    state.stationBlend = damp(
        state.stationBlend,
        targetStationBlend,
        1.35,
        frameDelta
    );
    state.curveDrift = damp(
        state.curveDrift,
        Math.sin(elapsedTime * 0.19) * 0.025 * state.speed,
        1.1,
        frameDelta
    );
    state.nearTravel = wrapTravel(
        state.nearTravel + (frameDelta * state.speed * TRAIN_WINDOW_LAYER_SPEEDS.near)
    );
    state.midTravel = wrapTravel(
        state.midTravel + (frameDelta * state.speed * TRAIN_WINDOW_LAYER_SPEEDS.mid)
    );
    state.farTravel = wrapTravel(
        state.farTravel + (frameDelta * state.speed * TRAIN_WINDOW_LAYER_SPEEDS.far)
    );

    return state;
};
