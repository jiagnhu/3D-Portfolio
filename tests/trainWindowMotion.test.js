import test from 'node:test';
import assert from 'node:assert/strict';

import {
    TRAIN_WINDOW_LAYER_SPEEDS,
    TRAIN_WINDOW_TRAVEL_PERIOD,
    createTrainWindowMotionState,
    stepTrainWindowMotion
} from '../src/utils/trainWindowMotion.js';

test('uses distinct near, middle, and far travel speeds', () => {
    assert.ok(TRAIN_WINDOW_LAYER_SPEEDS.near > TRAIN_WINDOW_LAYER_SPEEDS.mid);
    assert.ok(TRAIN_WINDOW_LAYER_SPEEDS.mid > TRAIN_WINDOW_LAYER_SPEEDS.far);
    assert.equal(TRAIN_WINDOW_TRAVEL_PERIOD, 251);
});

test('advances all layers without resetting their relative travel', () => {
    const state = createTrainWindowMotionState(1);
    stepTrainWindowMotion(state, {
        delta: 1 / 60,
        elapsedTime: 1,
        movementFactor: 1
    });

    assert.ok(state.nearTravel > state.midTravel);
    assert.ok(state.midTravel > state.farTravel);
    assert.equal(state.stationBlend, 0);
});

test('damps to a station stop and resumes without resetting travel', () => {
    const state = createTrainWindowMotionState(1);
    for (let frame = 0; frame < 180; frame += 1) {
        stepTrainWindowMotion(state, {
            delta: 1 / 60,
            elapsedTime: frame / 60,
            movementFactor: 1
        });
    }
    const beforeStop = state.nearTravel;

    for (let frame = 180; frame < 600; frame += 1) {
        stepTrainWindowMotion(state, {
            delta: 1 / 60,
            elapsedTime: frame / 60,
            movementFactor: 0
        });
    }

    assert.ok(state.speed < 0.001);
    assert.ok(state.stationBlend > 0.99);
    assert.ok(state.nearTravel >= beforeStop);
    const stoppedTravel = state.nearTravel;

    for (let frame = 600; frame < 720; frame += 1) {
        stepTrainWindowMotion(state, {
            delta: 1 / 60,
            elapsedTime: frame / 60,
            movementFactor: 1
        });
    }

    assert.ok(state.speed > 0.9);
    assert.equal(state.stationBlend < 0.1, true);
    assert.ok(state.nearTravel > stoppedTravel);
});

test('caps long frames and keeps every output finite', () => {
    const state = createTrainWindowMotionState(1);
    stepTrainWindowMotion(state, {
        delta: 5,
        elapsedTime: 10,
        movementFactor: 4
    });

    Object.values(state).forEach((value) => assert.equal(Number.isFinite(value), true));
    assert.ok(state.speed <= 1);
    assert.ok(Math.abs(state.curveDrift) <= 0.03);
});
