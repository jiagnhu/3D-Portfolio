import test from 'node:test';
import assert from 'node:assert/strict';

import {
    TRAIN_WINDOW_FRAGMENT_SHADER,
    createTrainWindowMaterial,
    applyTrainWindowMotion
} from '../src/components/canvas/train/trainWindowMaterial.js';

test('builds full and LOW variants without separate material-per-window state', () => {
    const full = createTrainWindowMaterial({ lowDetail: false });
    const low = createTrainWindowMaterial({ lowDetail: true });

    assert.equal(full.defines.TRAIN_WINDOW_LOW_DETAIL, 0);
    assert.equal(full.userData.layerCount, 3);
    assert.equal(full.userData.dynamicGlassHighlight, true);
    assert.equal(low.defines.TRAIN_WINDOW_LOW_DETAIL, 1);
    assert.equal(low.userData.layerCount, 2);
    assert.equal(low.userData.dynamicGlassHighlight, false);
    assert.equal('uWindowSeed' in full.uniforms, false);

    full.dispose();
    low.dispose();
});

test('clips rounded corners and keeps antialiasing inside the mask', () => {
    assert.match(TRAIN_WINDOW_FRAGMENT_SHADER, /roundedRectDistance/);
    assert.match(TRAIN_WINDOW_FRAGMENT_SHADER, /if \(windowDistance > 0\.0\) discard;/);
    assert.match(TRAIN_WINDOW_FRAGMENT_SHADER, /smoothstep\(0\.0, 0\.035, -windowDistance\)/);
});

test('contains deterministic near, middle, far, station, and glass functions', () => {
    assert.match(TRAIN_WINDOW_FRAGMENT_SHADER, /renderNearLayer/);
    assert.match(TRAIN_WINDOW_FRAGMENT_SHADER, /renderMidLayer/);
    assert.match(TRAIN_WINDOW_FRAGMENT_SHADER, /renderFarLayer/);
    assert.match(TRAIN_WINDOW_FRAGMENT_SHADER, /renderStationLayer/);
    assert.match(TRAIN_WINDOW_FRAGMENT_SHADER, /renderStaticGlass/);
    assert.match(TRAIN_WINDOW_FRAGMENT_SHADER, /TRAIN_WINDOW_LOW_DETAIL/);
});

test('copies numeric motion state into existing uniforms', () => {
    const material = createTrainWindowMaterial({ lowDetail: false });
    const state = {
        speed: 0.75,
        nearTravel: 9,
        midTravel: 5,
        farTravel: 2,
        curveDrift: 0.012,
        stationBlend: 0.4
    };

    applyTrainWindowMotion(material, state);

    assert.equal(material.uniforms.uSpeed.value, 0.75);
    assert.equal(material.uniforms.uNearTravel.value, 9);
    assert.equal(material.uniforms.uMidTravel.value, 5);
    assert.equal(material.uniforms.uFarTravel.value, 2);
    assert.equal(material.uniforms.uCurveDrift.value, 0.012);
    assert.equal(material.uniforms.uStationBlend.value, 0.4);
    material.dispose();
});
