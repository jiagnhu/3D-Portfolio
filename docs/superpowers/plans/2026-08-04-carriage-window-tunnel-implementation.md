# Carriage Window Tunnel Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the leaking mechanical window bars with a clipped monochrome tunnel view that uses three parallax layers on full quality and two layers without dynamic glass highlights on LOW/mobile quality.

**Architecture:** A pure motion-state module owns damped speed, layer travel, turn drift, and station blending. A shared `ShaderMaterial` renders all scenery and rounded-window clipping on each window plane, while a focused React Three Fiber component owns shared resources and updates only numeric uniforms from the existing `movementFactor`.

**Tech Stack:** React 19, React Three Fiber 9, Three.js 0.182, GLSL 1, Node test runner, Vite 7.

## Global Constraints

- Preserve the existing camera path, scroll mapping, train route, carriage dimensions, side-door behavior, and Gallery / Studio / About / Contact scenes.
- Desktop/full quality renders near, middle, and far layers.
- LOW/mobile quality renders near and far layers and disables dynamic glass highlights.
- Window content must be discarded outside the rounded window mask; antialiasing may occur only on the inside edge.
- `movementFactor` remains the only train-motion input; no second journey state machine or user-agent detector may be added.
- Do not create Geometry, Material, Texture, Vector, or arrays in `useFrame`.
- Do not add render targets, realtime reflections, lights, shadows, or postprocessing.
- The repository currently has no `HEAD` and all files are untracked. Do not create a partial root commit; leave commit creation to the user after the full repository baseline is established.

## File Map

- Create `src/utils/trainWindowMotion.js`: framework-free damped motion state and layer speed constants.
- Create `src/components/canvas/train/trainWindowMaterial.js`: GLSL source, `ShaderMaterial` factory, and uniform updater.
- Create `src/components/canvas/train/CarriageWindowView.jsx`: window layout, shared geometry/material lifecycle, and the single frame update.
- Modify `src/components/canvas/train/TrainCarriage.jsx`: remove `MovingWindowBand` and mount `CarriageWindowView` at the same location.
- Create `tests/trainWindowMotion.test.js`: pure motion behavior and continuity tests.
- Create `tests/trainWindowMaterial.test.js`: material mode, clipping, palette, and uniform tests.
- Modify `tests/trainCarriage.test.js`: integration assertions that reject the legacy bar implementation.

---

### Task 1: Damped Window Motion State

**Files:**
- Create: `src/utils/trainWindowMotion.js`
- Create: `tests/trainWindowMotion.test.js`

**Interfaces:**
- Produces: `TRAIN_WINDOW_LAYER_SPEEDS`, `TRAIN_WINDOW_TRAVEL_PERIOD`, `createTrainWindowMotionState(movementFactor)`, and `stepTrainWindowMotion(state, { delta, elapsedTime, movementFactor })`.
- State shape: `{ speed, nearTravel, midTravel, farTravel, curveDrift, stationBlend }` with numeric fields mutated in place and returned.

- [ ] **Step 1: Write the failing motion tests**

Create `tests/trainWindowMotion.test.js` with these cases:

```js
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
```

- [ ] **Step 2: Run the motion tests and verify RED**

Run:

```bash
node --test tests/trainWindowMotion.test.js
```

Expected: FAIL with `ERR_MODULE_NOT_FOUND` for `src/utils/trainWindowMotion.js`.

- [ ] **Step 3: Implement the minimal pure motion module**

Create `src/utils/trainWindowMotion.js` with local `clamp` and exponential `damp` helpers. Use these exact public constants and state fields:

```js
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
```

- [ ] **Step 4: Run the motion tests and verify GREEN**

Run `node --test tests/trainWindowMotion.test.js`.

Expected: 4 passing tests, 0 failures.

---

### Task 2: Shared Clipped Shader Material

**Files:**
- Create: `src/components/canvas/train/trainWindowMaterial.js`
- Create: `tests/trainWindowMaterial.test.js`

**Interfaces:**
- Consumes: the state object returned by `stepTrainWindowMotion`.
- Produces: `TRAIN_WINDOW_VERTEX_SHADER`, `TRAIN_WINDOW_FRAGMENT_SHADER`, `createTrainWindowMaterial({ lowDetail })`, and `applyTrainWindowMotion(material, state)`.
- Material metadata: `material.userData.layerCount` is `3` or `2`; `material.userData.dynamicGlassHighlight` is the inverse of `lowDetail`.

- [ ] **Step 1: Write failing material tests**

Create `tests/trainWindowMaterial.test.js`:

```js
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
```

- [ ] **Step 2: Run the material tests and verify RED**

Run `node --test tests/trainWindowMaterial.test.js`.

Expected: FAIL with `ERR_MODULE_NOT_FOUND` for `trainWindowMaterial.js`.

- [ ] **Step 3: Implement the material factory and uniform updater**

Create `src/components/canvas/train/trainWindowMaterial.js`. The vertex shader must derive a constant per-Mesh seed and side from `modelMatrix`, so all windows can share one material:

```js
import * as THREE from 'three';

import { TRAIN_WINDOW_TRAVEL_PERIOD } from '../../../utils/trainWindowMotion';
import { TRAIN_INTERIOR_STYLE } from './trainInteriorStyle';
```

```glsl
varying vec2 vWindowUv;
varying float vWindowSeed;
varying float vWindowSide;

void main() {
    vWindowUv = uv;
    vec3 worldOrigin = (modelMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz;
    vec3 worldNormal = normalize(mat3(modelMatrix) * vec3(0.0, 0.0, 1.0));
    vWindowSeed = floor(abs(worldOrigin.z) * 17.0 + (worldNormal.x > 0.0 ? 43.0 : 7.0));
    vWindowSide = worldNormal.x >= 0.0 ? 1.0 : -1.0;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
```

The fragment shader must declare uniforms named `uFogColor`, `uTunnelColor`, `uStructureColor`, `uLightColor`, `uSpeed`, `uNearTravel`, `uMidTravel`, `uFarTravel`, `uCurveDrift`, `uStationBlend`, and `uTravelPeriod`. Initialize `uTravelPeriod` from `TRAIN_WINDOW_TRAVEL_PERIOD`. Implement these exact functions:

- `hash11(float)`: deterministic cell variation; no time argument. Every layer must pass its cell index through `mod(cellIndex, uTravelPeriod)` before hashing, so resetting travel at the exact period is visually continuous.
- `roundedRectDistance(vec2, vec2, float)`: rounded UV clipping.
- `renderFarLayer(vec2, float)`: fog gradient, slow silhouettes, sparse lights.
- `renderMidLayer(vec2, float)`: staggered bricks, arches, pipes; wrap its call in `#if TRAIN_WINDOW_LOW_DETAIL == 0`.
- `renderNearLayer(vec2, float)`: varied-width posts, cable poles, signs, and passing lights.
- `renderStationLayer(vec2, float)`: sparse wall courses, columns, and ceiling lights for the stopped blend.
- `renderStaticGlass(vec2, float)`: edge darkening, deterministic dirt, and sparse scratches.
- `renderDynamicGlassHighlight(vec2, float)`: call only inside `#if TRAIN_WINDOW_LOW_DETAIL == 0`.

The shader `main` must apply the mask before any layer composition:

```glsl
vec2 centeredUv = vWindowUv - 0.5;
float windowDistance = roundedRectDistance(centeredUv, vec2(0.485, 0.465), 0.055);
if (windowDistance > 0.0) discard;
float insideEdge = smoothstep(0.0, 0.035, -windowDistance);
```

Compute signed UV travel with `vWindowSide`, add `uCurveDrift` at increasing amplitudes from far to near, blend tunnel scenery toward `renderStationLayer` using `uStationBlend`, then composite static glass. The full variant additionally composites a maximum 8% white highlight tied to the passing-light cell; LOW must compile that branch out.

Create the material with existing `TRAIN_INTERIOR_STYLE.window` colors, `THREE.DoubleSide`, `depthWrite: true`, `depthTest: true`, `transparent: false`, and `toneMapped = false`. Add metadata and update uniforms without allocating objects:

```js
export const createTrainWindowMaterial = ({ lowDetail = false } = {}) => {
    const material = new THREE.ShaderMaterial({
        defines: {
            TRAIN_WINDOW_LOW_DETAIL: lowDetail ? 1 : 0
        },
        uniforms: {
            uFogColor: { value: new THREE.Color(TRAIN_INTERIOR_STYLE.window.fog) },
            uTunnelColor: { value: new THREE.Color(TRAIN_INTERIOR_STYLE.window.tunnel) },
            uStructureColor: { value: new THREE.Color(TRAIN_INTERIOR_STYLE.window.structure) },
            uLightColor: { value: new THREE.Color(TRAIN_INTERIOR_STYLE.window.light) },
            uSpeed: { value: 0 },
            uNearTravel: { value: 0 },
            uMidTravel: { value: 0 },
            uFarTravel: { value: 0 },
            uCurveDrift: { value: 0 },
            uStationBlend: { value: 0 },
            uTravelPeriod: { value: TRAIN_WINDOW_TRAVEL_PERIOD }
        },
        vertexShader: TRAIN_WINDOW_VERTEX_SHADER,
        fragmentShader: TRAIN_WINDOW_FRAGMENT_SHADER,
        side: THREE.DoubleSide,
        depthWrite: true,
        depthTest: true,
        transparent: false
    });

    material.toneMapped = false;
    material.userData.layerCount = lowDetail ? 2 : 3;
    material.userData.dynamicGlassHighlight = !lowDetail;
    return material;
};

export const applyTrainWindowMotion = (material, state) => {
    material.uniforms.uSpeed.value = state.speed;
    material.uniforms.uNearTravel.value = state.nearTravel;
    material.uniforms.uMidTravel.value = state.midTravel;
    material.uniforms.uFarTravel.value = state.farTravel;
    material.uniforms.uCurveDrift.value = state.curveDrift;
    material.uniforms.uStationBlend.value = state.stationBlend;
};
```

- [ ] **Step 4: Run the material tests and verify GREEN**

Run `node --test tests/trainWindowMaterial.test.js`.

Expected: 4 passing tests, 0 failures and no Three.js warnings.

---

### Task 3: Window Component and TrainCarriage Integration

**Files:**
- Create: `src/components/canvas/train/CarriageWindowView.jsx`
- Modify: `src/components/canvas/train/TrainCarriage.jsx`
- Modify: `tests/trainCarriage.test.js`

**Interfaces:**
- Consumes: `{ length, door, movementFactor, lowDetail }`, `createTrainWindowMotionState`, `stepTrainWindowMotion`, `createTrainWindowMaterial`, and `applyTrainWindowMotion`.
- Produces: default React component `CarriageWindowView`; it owns one `PlaneGeometry`, one unit `BoxGeometry` for four frame bars, one shader material, and one frame material per mounted carriage.

- [ ] **Step 1: Replace the legacy source assertion with failing integration assertions**

At the end of `tests/trainCarriage.test.js`, replace `renders moving tunnel structure over the readable window field` with:

```js
test('mounts the shared clipped carriage window view', () => {
    assert.match(carriageSource, /import CarriageWindowView/);
    assert.match(carriageSource, /<CarriageWindowView/);
});

test('removes the leaking legacy window bar geometry', () => {
    assert.doesNotMatch(carriageSource, /MovingWindowBand/);
    assert.doesNotMatch(carriageSource, /streaksRef/);
    assert.doesNotMatch(carriageSource, /travelOffsetRef/);
    assert.doesNotMatch(carriageSource, /window-post-/);
    assert.doesNotMatch(carriageSource, /window-light-/);
    assert.doesNotMatch(carriageSource, /window-tunnel-/);
});
```

Also read `CarriageWindowView.jsx` into `carriageWindowSource` and add:

```js
test('shares window resources and disposes them on unmount', () => {
    assert.match(carriageWindowSource, /useMemo\(\(\) => new THREE\.PlaneGeometry/);
    assert.match(carriageWindowSource, /createTrainWindowMaterial/);
    assert.match(carriageWindowSource, /geometry\.dispose\(\)/);
    assert.match(carriageWindowSource, /frameGeometry\.dispose\(\)/);
    assert.match(carriageWindowSource, /material\.dispose\(\)/);
    assert.doesNotMatch(carriageWindowSource, /new THREE\.[A-Za-z]+\([^)]*\)[\s\S]{0,120}useFrame/);
});
```

- [ ] **Step 2: Run the carriage integration tests and verify RED**

Run `node --test tests/trainCarriage.test.js`.

Expected: the new `CarriageWindowView` assertions fail while existing carriage tests remain green.

- [ ] **Step 3: Implement `CarriageWindowView` with shared resources**

Create `src/components/canvas/train/CarriageWindowView.jsx` with:

```jsx
import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Edges } from '@react-three/drei';
import * as THREE from 'three';

import {
    createTrainWindowMotionState,
    stepTrainWindowMotion
} from '../../../utils/trainWindowMotion';
import {
    applyTrainWindowMotion,
    createTrainWindowMaterial
} from './trainWindowMaterial';
import { TRAIN_LINE_COLORS } from './trainLineStyle';

const CARRIAGE_WIDTH = 7;
const WINDOW_HEIGHT = 0.92;
const WINDOW_LENGTH = 4.7;
const WINDOW_FRAME_BARS = Object.freeze([
    { id: 'top', position: [0, 0.51, -0.02], scale: [4.96, 0.14, 0.08] },
    { id: 'bottom', position: [0, -0.51, -0.02], scale: [4.96, 0.14, 0.08] },
    { id: 'left', position: [-2.41, 0, -0.02], scale: [0.14, 0.92, 0.08] },
    { id: 'right', position: [2.41, 0, -0.02], scale: [0.14, 0.92, 0.08] }
]);

export const getCarriageWindowPositions = ({ length, door }) => {
    const positions = [];
    const doorLocalZ = door
        ? door.relativeZ + (length / 2) + 2
        : Number.POSITIVE_INFINITY;

    for (let localZ = (length / 2) - 7; localZ > (-length / 2) + 5; localZ -= 9) {
        if (Math.abs(localZ - doorLocalZ) > 3.5) positions.push(localZ);
    }
    return positions;
};

const CarriageWindowView = ({
    length,
    door,
    movementFactor = 1,
    lowDetail = false
}) => {
    const motionRef = useRef(null);
    if (motionRef.current == null) {
        motionRef.current = createTrainWindowMotionState(movementFactor);
    }
    const windowPositions = useMemo(
        () => getCarriageWindowPositions({ length, door }),
        [door, length]
    );
    const geometry = useMemo(
        () => new THREE.PlaneGeometry(WINDOW_LENGTH, WINDOW_HEIGHT),
        []
    );
    const frameGeometry = useMemo(
        () => new THREE.BoxGeometry(1, 1, 1),
        []
    );
    const material = useMemo(
        () => createTrainWindowMaterial({ lowDetail }),
        [lowDetail]
    );
    const frameMaterial = useMemo(
        () => new THREE.MeshBasicMaterial({ color: TRAIN_LINE_COLORS.paperDark }),
        []
    );

    useEffect(() => () => {
        geometry.dispose();
        frameGeometry.dispose();
        material.dispose();
        frameMaterial.dispose();
    }, [frameGeometry, frameMaterial, geometry, material]);

    useFrame(({ clock }, delta) => {
        const state = stepTrainWindowMotion(motionRef.current, {
            delta,
            elapsedTime: clock.getElapsedTime(),
            movementFactor
        });
        applyTrainWindowMotion(material, state);
    });

    return (
        <group name="carriage-window-views">
            {windowPositions.flatMap((localZ) => (
                [-1, 1].map((side) => (
                    <group
                        key={`window-${side}-${localZ}`}
                        position={[
                            side * ((CARRIAGE_WIDTH / 2) - 0.095),
                            0.12,
                            localZ
                        ]}
                        rotation={[0, side * Math.PI / 2, 0]}
                    >
                        <mesh
                            geometry={geometry}
                            material={material}
                        />
                        {WINDOW_FRAME_BARS.map((bar) => (
                            <mesh
                                key={bar.id}
                                geometry={frameGeometry}
                                material={frameMaterial}
                                position={bar.position}
                                scale={bar.scale}
                            >
                                <Edges color={TRAIN_LINE_COLORS.graphite} threshold={15} />
                            </mesh>
                        ))}
                    </group>
                ))
            ))}
        </group>
    );
};

export default CarriageWindowView;
```

- [ ] **Step 4: Remove the old component and integrate the new one**

In `TrainCarriage.jsx`:

1. Change the React import to `import { useRef, useState } from 'react';`.
2. Add `import CarriageWindowView from './CarriageWindowView';`.
3. Delete the complete `MovingWindowBand` function.
4. Replace its JSX call with the same prop values:

```jsx
<CarriageWindowView
    length={length}
    door={config.doors[0]}
    movementFactor={movementFactor}
    lowDetail={lowDetail}
/>
```

Do not move the call outside `CarriageMotionRig`; the window must retain the carriage's existing damped body movement.

- [ ] **Step 5: Run focused tests and lint**

Run:

```bash
node --test tests/trainWindowMotion.test.js tests/trainWindowMaterial.test.js tests/trainCarriage.test.js
npx eslint src/utils/trainWindowMotion.js src/components/canvas/train/trainWindowMaterial.js src/components/canvas/train/CarriageWindowView.jsx src/components/canvas/train/TrainCarriage.jsx tests/trainWindowMotion.test.js tests/trainWindowMaterial.test.js tests/trainCarriage.test.js
```

Expected: all focused tests pass and ESLint exits 0.

---

### Task 4: Full Verification and Browser Acceptance

**Files:**
- Modify only if verification exposes a defect: the files listed in Tasks 1–3 and their focused tests.

**Interfaces:**
- Consumes: the integrated carriage window implementation.
- Produces: test/build evidence and browser observations for full and LOW modes.

- [ ] **Step 1: Run the complete automated suite**

Run:

```bash
npm test
npm run build
```

Expected: Node suite has 0 failures; Vite production build exits 0 without Shader import or JSX errors.

- [ ] **Step 2: Verify full-quality behavior in the browser**

Open `http://127.0.0.1:5173/`, enter the train, and inspect both sides of one project carriage while moving, slowing, stopped, and restarting.

Accept only if:

- near posts/lights move fastest, middle brick/pipe structures move at medium speed, and far fog/lights move slowest;
- window patterns differ across adjacent windows without per-frame flicker;
- no pixel or object appears on wall, floor, roof, door, or beyond rounded window corners;
- stopping blends toward sparse platform structure without a hard cut;
- static glass dirt and scratches remain subtle, and passing lights create only a weak highlight;
- the camera path, scrolling, doors, and room entry remain unchanged.

- [ ] **Step 3: Verify LOW behavior**

Start a fresh browser context with a mobile user agent and inject the following before the application loads, then open `http://127.0.0.1:5173/` and confirm the overlay reports `LOW`:

```js
Object.defineProperty(navigator, 'hardwareConcurrency', {
    configurable: true,
    get: () => 4
});
```

Enter the same carriage and inspect the windows.

Accept only if:

- exactly the near and far visual layers remain perceptible;
- the middle brick/pipe layer and dynamic glass highlight are absent;
- rounded clipping, static glass dirt, stopping, and restart behavior still work;
- console contains no Shader compile errors, React warnings, or repeating runtime errors.

- [ ] **Step 4: Record final change scope**

Use `git status --short` and report only the seven planned source/test files plus this plan/spec documentation as task-owned changes. Do not stage or commit because the repository has no baseline `HEAD`.
