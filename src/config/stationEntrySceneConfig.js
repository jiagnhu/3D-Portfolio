import * as THREE from 'three';

export const LINE_ART_PHASES = Object.freeze({
    STATION: 'station',
    APPROACH: 'approach',
    DOOR: 'door',
    BOARDING: 'boarding',
    INTERIOR: 'interior'
});

export const STATION_ENTRY_LAYOUT = Object.freeze({
    FLOOR_Y: -1.75,
    TRACK_BED_Y: -2.47,
    SLEEPER_Y: -2.29,
    RAIL_Y: -2.18,
    RAIL_HEIGHT: 0.14,
    TRAIN_WHEEL_Y: -1.71,
    TRAIN_WHEEL_RADIUS: 0.4,
    TRAIN_CENTER_X: 4,
    TRAIN_SIDE_X: 0.68,
    TRAIN_START_Z: 8,
    TRAIN_END_Z: -70,
    SIDE_DOOR_Z: 3.5,
    SIDE_DOOR_WIDTH: 3.2,
    ARCH_Z: Object.freeze([22, 10, 0, -10, -20, -30, -40, -50, -60, -70, -80]),
    LAMP_Z: Object.freeze([17, 5, -5, -15, -25, -35, -45, -55, -65]),
    WINDOW_Z: Object.freeze([-7, -15, -23, -31, -39, -47, -55, -63]),
    BENCH_Z: Object.freeze([-6, -28, -50])
});

export const STATION_ENTRY_MOTION = Object.freeze({
    CAMERA_FOV: 54,
    CAMERA_NEAR: 0.1,
    CAMERA_FAR: 160,
    IDLE_DAMPING: 3.2,
    BOARDING_DAMPING: 1.8,
    COMPLETION_THRESHOLD: 0.985,
    DOOR_OPEN_START: 0.26,
    DOOR_OPEN_END: 0.46,
    PHASE_THRESHOLDS: Object.freeze([0.18, 0.44, 0.64, 0.86])
});

export const STATION_ENTRY_PARALLAX = Object.freeze({
    HORIZONTAL_DEGREES: 2,
    VERTICAL_DEGREES: 1.1,
    POSITION_X: 0.05,
    POSITION_Y: 0.02,
    DAMPING: 5.5,
    FADE_START: 0.18,
    FADE_END: 0.48
});

export const STATION_ENTRY_INPUT = Object.freeze({
    WHEEL_PROGRESS_SCALE: 0.00072,
    WHEEL_MAX_DELTA_PX: 120,
    WHEEL_LINE_HEIGHT_PX: 16,
    WHEEL_DEFAULT_PAGE_HEIGHT_PX: 800,
    TOUCH_PROGRESS_SCALE: 0.0024,
    KEY_PROGRESS_STEP: 0.1,
    ACTIVATION_PROGRESS_STEP: 0.2,
    FORWARD_KEYS: Object.freeze(['ArrowDown', 'ArrowRight', 'PageDown', 'Enter', ' ']),
    BACKWARD_KEYS: Object.freeze(['ArrowUp', 'ArrowLeft', 'PageUp', 'Backspace'])
});

export const STATION_PHASE_LABELS = Object.freeze({
    [LINE_ART_PHASES.STATION]: Object.freeze(['01', 'STATION']),
    [LINE_ART_PHASES.APPROACH]: Object.freeze(['02', 'APPROACH']),
    [LINE_ART_PHASES.DOOR]: Object.freeze(['03', 'DOOR']),
    [LINE_ART_PHASES.BOARDING]: Object.freeze(['04', 'BOARDING']),
    [LINE_ART_PHASES.INTERIOR]: Object.freeze(['05', 'CAR 01'])
});

export const STATION_JOURNEY_STEPS = Object.freeze([
    Object.freeze(['01', '站台', LINE_ART_PHASES.STATION]),
    Object.freeze(['02', '前行', LINE_ART_PHASES.APPROACH]),
    Object.freeze(['03', '车门', LINE_ART_PHASES.DOOR]),
    Object.freeze(['04', '登车', LINE_ART_PHASES.BOARDING]),
    Object.freeze(['05', '车厢', LINE_ART_PHASES.INTERIOR])
]);

export const getLineArtPhaseIndex = (phase) => (
    STATION_JOURNEY_STEPS.findIndex(([, , stepPhase]) => stepPhase === phase)
);

const toVector3 = (point) => new THREE.Vector3(...point);

const CAMERA_POSITION_CURVE = new THREE.CatmullRomCurve3([
    [-7.15, -0.08, 24],
    [-6.8, -0.06, 19],
    [-6, -0.03, 14],
    [-5, 0, 9.5],
    [-4.2, 0.01, 6],
    [-3.5, 0.02, 4],
    [-2.5, 0.03, 3.5],
    [-1.2, 0.04, 3.5],
    [0.2, 0.05, 3.5],
    [1.35, 0.055, 3.5],
    [2.6, 0.06, 3],
    [3.5, 0.06, 0],
    [4, 0.06, -6]
].map(toVector3), false, 'centripetal');

const CAMERA_LOOK_OFFSET_CURVE = new THREE.CatmullRomCurve3([
    [5.95, 0.23, -74],
    [6, 0.21, -62],
    [6, 0.19, -50],
    [6, 0.16, -38],
    [6, 0.13, -26],
    [6, 0.1, -15],
    [6, 0.07, -8],
    [5, 0.05, -4],
    [5, 0.03, -1.5],
    [5, 0.01, -0.2],
    [5.5, 0, 0],
    [5.5, 0, 0],
    [5.5, 0, 0],
    [5.5, 0, 0],
    [6, 0, 0],
    [9.66, 0, -2.59],
    [8.66, 0, -5],
    [7.07, 0, -7.07],
    [5, 0, -8.66],
    [2.59, 0, -9.66],
    [0, -0.06, -10]
].map(toVector3), false, 'centripetal');

const positionPoint = new THREE.Vector3();
const lookOffsetPoint = new THREE.Vector3();

export const clampLineArtProgress = (progress) => (
    Math.min(1, Math.max(0, Number.isFinite(progress) ? progress : 0))
);

export const getLineArtPointerTarget = (
    clientX,
    clientY,
    viewportWidth,
    viewportHeight,
    target = { x: 0, y: 0 }
) => {
    if (
        !Number.isFinite(clientX)
        || !Number.isFinite(clientY)
        || !Number.isFinite(viewportWidth)
        || !Number.isFinite(viewportHeight)
        || viewportWidth <= 0
        || viewportHeight <= 0
    ) {
        target.x = 0;
        target.y = 0;
        return target;
    }

    target.x = THREE.MathUtils.clamp((clientX / viewportWidth) * 2 - 1, -1, 1);
    target.y = THREE.MathUtils.clamp(1 - ((clientY / viewportHeight) * 2), -1, 1);
    return target;
};

export const getLineArtParallaxWeight = (progress) => {
    const value = clampLineArtProgress(progress);
    const start = STATION_ENTRY_PARALLAX.FADE_START;
    const end = STATION_ENTRY_PARALLAX.FADE_END;

    if (value <= start) return 1;
    if (value >= end) return 0;

    const localProgress = (value - start) / (end - start);
    const easedProgress = localProgress * localProgress * (3 - (2 * localProgress));
    return 1 - easedProgress;
};

export const normalizeLineArtWheelDelta = (
    deltaY,
    deltaMode = 0,
    viewportHeight = STATION_ENTRY_INPUT.WHEEL_DEFAULT_PAGE_HEIGHT_PX
) => {
    if (!Number.isFinite(deltaY)) return 0;

    const pageHeight = Number.isFinite(viewportHeight) && viewportHeight > 0
        ? viewportHeight
        : STATION_ENTRY_INPUT.WHEEL_DEFAULT_PAGE_HEIGHT_PX;
    const pixelDelta = deltaMode === 1
        ? deltaY * STATION_ENTRY_INPUT.WHEEL_LINE_HEIGHT_PX
        : deltaMode === 2
            ? deltaY * pageHeight
            : deltaY;

    return THREE.MathUtils.clamp(
        pixelDelta,
        -STATION_ENTRY_INPUT.WHEEL_MAX_DELTA_PX,
        STATION_ENTRY_INPUT.WHEEL_MAX_DELTA_PX
    );
};

export const getLineArtWheelProgress = (
    progress,
    deltaY,
    deltaMode = 0,
    viewportHeight = STATION_ENTRY_INPUT.WHEEL_DEFAULT_PAGE_HEIGHT_PX
) => (
    clampLineArtProgress(
        progress + (
            normalizeLineArtWheelDelta(deltaY, deltaMode, viewportHeight)
            * STATION_ENTRY_INPUT.WHEEL_PROGRESS_SCALE
        )
    )
);

export const getLineArtTouchProgress = (progress, previousY, nextY) => {
    if (!Number.isFinite(previousY) || !Number.isFinite(nextY)) {
        return clampLineArtProgress(progress);
    }

    return clampLineArtProgress(
        progress + ((previousY - nextY) * STATION_ENTRY_INPUT.TOUCH_PROGRESS_SCALE)
    );
};

export const getLineArtKeyProgress = (progress, key) => {
    if (key === 'Home') return 0;
    if (key === 'End') return 1;
    if (STATION_ENTRY_INPUT.BACKWARD_KEYS.includes(key)) {
        return clampLineArtProgress(progress - STATION_ENTRY_INPUT.KEY_PROGRESS_STEP);
    }
    if (STATION_ENTRY_INPUT.FORWARD_KEYS.includes(key)) {
        const step = key === 'Enter' || key === ' '
            ? STATION_ENTRY_INPUT.ACTIVATION_PROGRESS_STEP
            : STATION_ENTRY_INPUT.KEY_PROGRESS_STEP;
        return clampLineArtProgress(progress + step);
    }

    return clampLineArtProgress(progress);
};

export const getLineArtPhase = (progress) => {
    const value = clampLineArtProgress(progress);
    const [stationEnd, approachEnd, doorEnd, boardingEnd] = (
        STATION_ENTRY_MOTION.PHASE_THRESHOLDS
    );

    if (value < stationEnd) return LINE_ART_PHASES.STATION;
    if (value < approachEnd) return LINE_ART_PHASES.APPROACH;
    if (value < doorEnd) return LINE_ART_PHASES.DOOR;
    if (value < boardingEnd) return LINE_ART_PHASES.BOARDING;
    return LINE_ART_PHASES.INTERIOR;
};

export const getLineArtDoorOpen = (progress) => {
    const value = clampLineArtProgress(progress);
    const start = STATION_ENTRY_MOTION.DOOR_OPEN_START;
    const end = STATION_ENTRY_MOTION.DOOR_OPEN_END;
    if (value <= start) return 0;
    if (value >= end) return 1;
    const localProgress = (value - start) / (end - start);
    return localProgress * localProgress * (3 - (2 * localProgress));
};

export const getLineArtCameraPose = (
    progress,
    target = { position: [0, 0, 0], lookAt: [0, 0, 0] }
) => {
    const value = clampLineArtProgress(progress);
    CAMERA_POSITION_CURVE.getPoint(value, positionPoint);
    CAMERA_LOOK_OFFSET_CURVE.getPoint(value, lookOffsetPoint);

    target.position[0] = positionPoint.x;
    target.position[1] = positionPoint.y;
    target.position[2] = positionPoint.z;
    target.lookAt[0] = positionPoint.x + lookOffsetPoint.x;
    target.lookAt[1] = positionPoint.y + lookOffsetPoint.y;
    target.lookAt[2] = positionPoint.z + lookOffsetPoint.z;

    return target;
};
