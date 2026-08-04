const damp = (current, target, smoothing, delta) => (
    target + ((current - target) * Math.exp(-smoothing * delta))
);

const clamp = (value, minimum, maximum) => (
    Math.max(minimum, Math.min(maximum, value))
);

export const createTrainMotionState = (movementFactor = 1) => ({
    speed: movementFactor,
    vertical: 0,
    verticalVelocity: 0,
    lean: 0,
    leanVelocity: 0,
    lastJointIndex: -1
});

export const stepTrainSuspension = (state, {
    elapsedTime,
    delta,
    movementFactor
}) => {
    const frameDelta = Math.min(delta, 1 / 20);
    state.speed = damp(state.speed, movementFactor, 1.7, frameDelta);

    const speed = state.speed;
    const suspensionTarget = (
        (Math.sin(elapsedTime * 0.82) * 0.014)
        + (Math.sin(elapsedTime * 1.47) * 0.008)
    ) * speed;
    const turnTarget = (
        (Math.sin(elapsedTime * 0.28) * 0.0045)
        + (Math.sin(elapsedTime * 0.13) * 0.0025)
    ) * speed;
    const jointIndex = Math.floor(elapsedTime * (0.58 + (speed * 0.34)));

    if (speed > 0.2 && jointIndex !== state.lastJointIndex) {
        state.verticalVelocity += 0.032 * speed;
        state.leanVelocity += (jointIndex % 2 === 0 ? -1 : 1) * 0.0026 * speed;
    }
    state.lastJointIndex = jointIndex;

    state.verticalVelocity += (suspensionTarget - state.vertical) * 18 * frameDelta;
    state.verticalVelocity *= Math.exp(-6.4 * frameDelta);
    state.vertical += state.verticalVelocity * frameDelta;

    state.leanVelocity += (turnTarget - state.lean) * 9 * frameDelta;
    state.leanVelocity *= Math.exp(-4.8 * frameDelta);
    state.lean += state.leanVelocity * frameDelta;

    state.vertical = clamp(state.vertical, -0.045, 0.045);
    state.lean = clamp(state.lean, -0.008, 0.008);

    return state;
};
