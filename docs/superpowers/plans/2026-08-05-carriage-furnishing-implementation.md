# Continuous Carriage Furnishing Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Fill every active train carriage with reusable railway fixtures, restrained passenger traces, and one distinctive environmental-storytelling bay for Gallery, Studio, About, and Contact.

**Architecture:** A pure configuration and clearance layer produces validated carriage-local placements. One furnishing layer mounted inside the existing `CarriageMotionRig` renders shared instanced primitives, non-interactive traces, and one destination theme while reusing manager-owned Three.js resources. Existing train, camera, door, room, audio, floor, and window systems remain unchanged.

**Tech Stack:** React 19, React Three Fiber 9, Drei 10, Three.js 0.182, JavaScript ES modules, Node test runner, Vite 7.

## Global Constraints

- Use Node `^20.19.0 || >=22.12.0`, matching `package.json`.
- Preserve the approved monochrome line-art style, camera path, route progress, `TrainJourneyController`, `CarriageMotionRig`, `LineArtCarriageFloor`, moving windows, side-door portals, inter-carriage doors, existing rooms, and route rollback flag.
- The content balance is 60% believable train facilities, 25% post-apocalyptic travel traces, and 15% portfolio environmental storytelling.
- The four project carriages use one shared infrastructure vocabulary plus exactly one signature zone each; later route carriages use the shared layer only.
- Keep the central aisle, side-door path, and both connection zones free of furnishings.
- Do not add GLB models, a second camera or input controller, realtime lights, shadow casters, postprocessing, network-loaded assets, audio, or new room interactions.
- Non-interactive furnishings must not participate in raycasting.
- Do not allocate Geometry, Material, Texture, Vector, Matrix, Quaternion, or arrays inside `useFrame`.
- Full detail adds at most 12 furnishing draw calls per active carriage; LOW detail adds at most 6.
- Full detail may animate two strap-group roots from one frame callback. LOW detail may keep straps static.
- Each production change follows RED → GREEN, then runs the focused test before its task commit.
- Stage only the paths listed in each task because the repository contains unrelated working-tree changes.

## File Map

- Modify `src/utils/trainCarriageGeometry.js`: share door/window geometry rules and validate furnishing clearances.
- Modify `src/components/canvas/train/CarriageWindowView.jsx`: consume the shared window-position helper without changing rendering.
- Create `src/config/carriageFurnishingConfig.js`: deterministic shared, trace, LOW, and destination-theme placements.
- Create `src/components/canvas/train/carriageFurnishingResources.js`: manager-owned geometry/material factory and disposer.
- Create `src/components/canvas/train/FurnishingInstanceBatch.jsx`: non-raycast instanced fill and wireframe rendering.
- Create `src/components/canvas/train/SharedCarriageFixtures.jsx`: racks, vents, wall equipment, seat details, and two strap rows.
- Create `src/components/canvas/train/PassengerTraces.jsx`: deterministic luggage and maintenance traces.
- Create `src/components/canvas/train/CarriageThemeZone.jsx`: four non-interactive signature bays.
- Create `src/components/canvas/train/CarriageFurnishingLayer.jsx`: composition boundary for fixtures, traces, and theme.
- Modify `src/components/canvas/corridor/InfiniteCorridorManager.jsx`: own and dispose furnishing resources.
- Modify `src/components/canvas/corridor/CorridorSegment.jsx`: pass resources through the active segment boundary.
- Modify `src/components/canvas/train/TrainCarriage.jsx`: mount one furnishing layer inside the existing motion rig.
- Read, do not modify, `src/config/portfolioContent.js`: supply the already confirmed education and work periods for the About journey label.
- Create `tests/carriageFurnishingLayout.test.js`: pure placement and clearance tests.
- Create `tests/carriageFurnishingConfig.test.js`: shared/theme/LOW configuration tests.
- Create `tests/carriageFurnishingResources.test.js`: resource lifecycle tests.
- Create `tests/carriageFurnishingComponents.test.js`: component structure, instancing, raycast, and frame-loop tests.
- Modify `tests/trainCarriage.test.js`: integration and manager-lifecycle assertions.
- Create `docs/evidence/carriage-furnishing/README.md`: final visual verification record.

---

### Task 1: Shared Window and Furnishing Clearance Geometry

**Files:**
- Modify: `src/utils/trainCarriageGeometry.js`
- Modify: `src/components/canvas/train/CarriageWindowView.jsx`
- Create: `tests/carriageFurnishingLayout.test.js`

**Interfaces:**
- Produces: `TRAIN_CARRIAGE_WINDOW_LENGTH`, `TRAIN_CARRIAGE_WINDOW_HEIGHT`, `getCarriageDoorLocalZ(door, length)`, `getCarriageWindowPositions({ length, door })`, `isFurnishingPlacementClear(placement, context)`.
- Placement shape: `{ id, category, side, surface, position: [x,y,z], bounds: [halfX,halfY,halfZ] }`.
- Clearance context: `{ length, door, displayRanges }`, where each display range is `{ side, centerZ, halfZ }`.

- [ ] **Step 1: Write the failing geometry tests**

Create `tests/carriageFurnishingLayout.test.js`:

```js
import test from 'node:test';
import assert from 'node:assert/strict';

import {
    getCarriageDoorLocalZ,
    getCarriageWindowPositions,
    isFurnishingPlacementClear
} from '../src/utils/trainCarriageGeometry.js';

const door = Object.freeze({ side: 'left', relativeZ: -18 });
const context = Object.freeze({
    length: 32,
    door,
    displayRanges: Object.freeze([
        Object.freeze({ side: 'right', centerZ: 4.5, halfZ: 0.95 })
    ])
});

const placement = (overrides = {}) => ({
    id: 'fixture',
    category: 'wall',
    side: 'left',
    surface: 'wall',
    position: [-3.32, 0.2, 5],
    bounds: [0.12, 0.4, 0.7],
    ...overrides
});

test('shares the exact side-door and window layout used by the carriage', () => {
    assert.equal(getCarriageDoorLocalZ(door, 32), 0);
    assert.deepEqual(getCarriageWindowPositions({ length: 32, door }), [9, -9]);
});

test('accepts a wall fixture on the solid pillar between door and window', () => {
    assert.equal(isFurnishingPlacementClear(placement(), context), true);
});

test('rejects aisle, side-door, connection, window, and display collisions', () => {
    assert.equal(isFurnishingPlacementClear(placement({
        category: 'floor',
        position: [-1.2, -1.3, 6]
    }), context), false);
    assert.equal(isFurnishingPlacementClear(placement({
        position: [-3.32, 0.2, 0]
    }), context), false);
    assert.equal(isFurnishingPlacementClear(placement({
        position: [-3.32, 0.2, 14]
    }), context), false);
    assert.equal(isFurnishingPlacementClear(placement({
        position: [-3.32, 0.2, 9]
    }), context), false);
    assert.equal(isFurnishingPlacementClear(placement({
        side: 'right',
        position: [3.32, 0.2, 4.5]
    }), context), false);
});

test('rejects low hanging geometry inside the camera envelope', () => {
    assert.equal(isFurnishingPlacementClear(placement({
        category: 'overhead',
        side: 'center',
        surface: 'ceiling',
        position: [0, 0.3, 5],
        bounds: [0.4, 0.35, 0.4]
    }), context), false);
});
```

- [ ] **Step 2: Run the focused test and verify RED**

Run:

```bash
node --test tests/carriageFurnishingLayout.test.js
```

Expected: FAIL because the five exported geometry functions/constants do not exist.

- [ ] **Step 3: Implement the shared geometry and clearance functions**

Append these exports to `src/utils/trainCarriageGeometry.js`, retaining the existing `TRAIN_DOOR_CENTER_OFFSET` import:

```js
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
```

In `CarriageWindowView.jsx`, remove the local `WINDOW_LENGTH` and `getCarriageWindowPositions`, then import and use the shared exports:

```js
import {
    TRAIN_CARRIAGE_WINDOW_LENGTH,
    getCarriageWindowPositions
} from '../../../utils/trainCarriageGeometry.js';

const geometry = useMemo(() => new THREE.PlaneGeometry(
    TRAIN_CARRIAGE_WINDOW_LENGTH,
    WINDOW_HEIGHT
), []);
```

- [ ] **Step 4: Run geometry and existing carriage tests**

Run:

```bash
node --test tests/carriageFurnishingLayout.test.js tests/trainCarriage.test.js
```

Expected: all tests pass and the existing window-position behavior remains unchanged.

- [ ] **Step 5: Commit the shared geometry contract**

```bash
git add src/utils/trainCarriageGeometry.js src/components/canvas/train/CarriageWindowView.jsx tests/carriageFurnishingLayout.test.js
git commit -m "feat: add carriage furnishing clearance rules"
```

---

### Task 2: Deterministic Furnishing Configuration

**Files:**
- Create: `src/config/carriageFurnishingConfig.js`
- Create: `tests/carriageFurnishingConfig.test.js`

**Interfaces:**
- Consumes: `isFurnishingPlacementClear(placement, context)` and `getCarriageNumberDisplayLayout(length, 3.5, 0.14)`.
- Produces: `CARRIAGE_FURNISHING_THEME_BY_ROOM`, `getCarriageFurnishingConfig(carriageConfig, { length, lowDetail })`, and `estimateCarriageFurnishingInstances(furnishing, lowDetail)`.
- Returned shape: `{ shared, traces, theme }`; `theme` is `null` or `{ id, kind, placement, parts, label, detail }`.

- [ ] **Step 1: Write failing configuration tests**

Create `tests/carriageFurnishingConfig.test.js`:

```js
import test from 'node:test';
import assert from 'node:assert/strict';

import {
    CARRIAGE_FURNISHING_DRAW_CALL_BUDGET,
    CARRIAGE_FURNISHING_INSTANCE_BUDGET,
    CARRIAGE_FURNISHING_THEME_BY_ROOM,
    estimateCarriageFurnishingInstances,
    getCarriageFurnishingConfig
} from '../src/config/carriageFurnishingConfig.js';
import { isFurnishingPlacementClear } from '../src/utils/trainCarriageGeometry.js';

const createCarriage = (roomId, side, segmentIndex = 0) => ({
    id: `carriage-${segmentIndex + 1}`,
    segmentIndex,
    destination: roomId ? { roomId, side } : null,
    doors: roomId ? [{ side, relativeZ: -18 }] : [],
    displays: []
});

test('maps each existing destination to one approved furnishing theme', () => {
    assert.deepEqual(CARRIAGE_FURNISHING_THEME_BY_ROOM, {
        gallery: 'gallery-archive',
        studio: 'studio-engineering',
        about: 'about-journey',
        contact: 'contact-communications'
    });
});

test('keeps the approved full and LOW draw-call budgets explicit', () => {
    assert.deepEqual(CARRIAGE_FURNISHING_DRAW_CALL_BUDGET, {
        full: 12,
        low: 6
    });
});

test('keeps expanded instance counts within explicit full and LOW budgets', () => {
    const carriage = createCarriage('gallery', 'left');
    const full = getCarriageFurnishingConfig(carriage, {
        length: 32,
        lowDetail: false
    });
    const low = getCarriageFurnishingConfig(carriage, {
        length: 32,
        lowDetail: true
    });

    assert.deepEqual(CARRIAGE_FURNISHING_INSTANCE_BUDGET, {
        full: 72,
        low: 40
    });
    assert.ok(estimateCarriageFurnishingInstances(full, false)
        <= CARRIAGE_FURNISHING_INSTANCE_BUDGET.full);
    assert.ok(estimateCarriageFurnishingInstances(low, true)
        <= CARRIAGE_FURNISHING_INSTANCE_BUDGET.low);
});

test('returns shared fixtures for project and later route carriages', () => {
    const project = getCarriageFurnishingConfig(
        createCarriage('gallery', 'left'),
        { length: 32, lowDetail: false }
    );
    const later = getCarriageFurnishingConfig(
        createCarriage(null, null, 5),
        { length: 32, lowDetail: false }
    );

    assert.ok(project.shared.length >= 12);
    assert.ok(later.shared.length >= 12);
    assert.equal(project.theme.kind, 'gallery-archive');
    assert.equal(later.theme, null);
});

test('keeps every configured placement outside reserved geometry', () => {
    ['gallery', 'studio', 'about', 'contact'].forEach((roomId, index) => {
        const side = index % 2 === 0 ? 'left' : 'right';
        const carriage = createCarriage(roomId, side, index);
        const result = getCarriageFurnishingConfig(
            carriage,
            { length: 32, lowDetail: false }
        );
        const displayRanges = [{ side: 'right', centerZ: 4.5, halfZ: 0.95 }];

        [...result.shared, ...result.traces, result.theme.placement].forEach((item) => {
            assert.equal(isFurnishingPlacementClear(item, {
                length: 32,
                door: carriage.doors[0],
                displayRanges
            }), true, item.id);
        });
    });
});

test('keeps every theme part inside its validated rotated anchor bounds', () => {
    ['gallery', 'studio', 'about', 'contact'].forEach((roomId, index) => {
        const result = getCarriageFurnishingConfig(
            createCarriage(roomId, index % 2 === 0 ? 'left' : 'right', index),
            { length: 32, lowDetail: false }
        );
        const [halfX, halfY, halfZ] = result.theme.placement.bounds;

        result.theme.parts.forEach((part) => {
            assert.ok(Math.abs(part.position[0]) + (part.scale[0] / 2) <= halfZ, part.id);
            assert.ok(Math.abs(part.position[1]) + (part.scale[1] / 2) <= halfY, part.id);
            assert.ok(Math.abs(part.position[2]) + (part.scale[2] / 2) <= halfX, part.id);
        });
    });
});

test('LOW detail keeps silhouettes and one static strap row while removing traces', () => {
    const carriage = createCarriage('studio', 'right', 1);
    const full = getCarriageFurnishingConfig(
        carriage,
        { length: 32, lowDetail: false }
    );
    const low = getCarriageFurnishingConfig(
        carriage,
        { length: 32, lowDetail: true }
    );

    assert.ok(low.shared.length < full.shared.length);
    assert.equal(low.traces.length, 0);
    assert.equal(low.shared.filter((item) => item.kind === 'strap-row').length, 1);
    assert.equal(low.theme.kind, 'studio-engineering');
});

test('selects passenger traces deterministically from the carriage index', () => {
    const first = getCarriageFurnishingConfig(
        createCarriage('gallery', 'left', 0),
        { length: 32, lowDetail: false }
    );
    const second = getCarriageFurnishingConfig(
        createCarriage('studio', 'right', 1),
        { length: 32, lowDetail: false }
    );
    const remounted = getCarriageFurnishingConfig(
        createCarriage('gallery', 'left', 0),
        { length: 32, lowDetail: false }
    );

    assert.notDeepEqual(first.traces.map(({ id }) => id), second.traces.map(({ id }) => id));
    assert.deepEqual(first.traces.map(({ id }) => id), remounted.traces.map(({ id }) => id));
    assert.ok(first.traces.length >= 3 && first.traces.length <= 5);
});
```

- [ ] **Step 2: Run the configuration tests and verify RED**

```bash
node --test tests/carriageFurnishingConfig.test.js
```

Expected: FAIL with `ERR_MODULE_NOT_FOUND` for `carriageFurnishingConfig.js`.

- [ ] **Step 3: Implement the deterministic configuration**

Create `src/config/carriageFurnishingConfig.js`:

```js
import {
    getCarriageNumberDisplayLayout,
    isFurnishingPlacementClear
} from '../utils/trainCarriageGeometry.js';
import {
    PORTFOLIO_EDUCATION,
    PORTFOLIO_EXPERIENCE
} from './portfolioContent.js';

export const CARRIAGE_FURNISHING_THEME_BY_ROOM = Object.freeze({
    gallery: 'gallery-archive',
    studio: 'studio-engineering',
    about: 'about-journey',
    contact: 'contact-communications'
});

export const CARRIAGE_FURNISHING_DRAW_CALL_BUDGET = Object.freeze({
    full: 12,
    low: 6
});

export const CARRIAGE_FURNISHING_INSTANCE_BUDGET = Object.freeze({
    full: 72,
    low: 40
});

const freezePlacement = (item) => {
    const rotation = Object.freeze(item.rotation ?? [0, 0, 0]);
    const scale = Object.freeze(item.scale ?? [1, 1, 1]);
    return Object.freeze({
        ...item,
        fullOnly: item.fullOnly ?? false,
        position: Object.freeze(item.position),
        bounds: Object.freeze(item.bounds),
        rotation,
        scale
    });
};

const SHARED_PLACEMENTS = Object.freeze([
    freezePlacement({ id: 'rack-lf', kind: 'rack', category: 'overhead', side: 'left', surface: 'interior', position: [-2.86, 0.82, 7.8], bounds: [0.38, 0.2, 2.6], scale: [0.76, 0.12, 5.2] }),
    freezePlacement({ id: 'rack-lr', kind: 'rack', category: 'overhead', side: 'left', surface: 'interior', position: [-2.86, 0.82, -7.8], bounds: [0.38, 0.2, 2.6], scale: [0.76, 0.12, 5.2] }),
    freezePlacement({ id: 'rack-rf', kind: 'rack', category: 'overhead', side: 'right', surface: 'interior', position: [2.86, 0.82, 7.8], bounds: [0.38, 0.2, 2.6], scale: [0.76, 0.12, 5.2] }),
    freezePlacement({ id: 'rack-rr', kind: 'rack', category: 'overhead', side: 'right', surface: 'interior', position: [2.86, 0.82, -7.8], bounds: [0.38, 0.2, 2.6], scale: [0.76, 0.12, 5.2] }),
    freezePlacement({ id: 'straps-left', kind: 'strap-row', category: 'overhead', side: 'left', surface: 'ceiling', position: [-1.92, 0.92, 7.5], bounds: [0.16, 0.25, 3.5] }),
    freezePlacement({ id: 'straps-right', kind: 'strap-row', category: 'overhead', side: 'right', surface: 'ceiling', position: [1.92, 0.92, -7.5], bounds: [0.16, 0.25, 3.5], fullOnly: true }),
    freezePlacement({ id: 'vent-forward', kind: 'vent', category: 'overhead', side: 'center', surface: 'ceiling', position: [0, 1.46, 7], bounds: [0.65, 0.08, 0.45], scale: [1.3, 0.12, 0.9] }),
    freezePlacement({ id: 'vent-center', kind: 'vent', category: 'overhead', side: 'center', surface: 'ceiling', position: [0, 1.46, 0], bounds: [0.65, 0.08, 0.45], scale: [1.3, 0.12, 0.9], fullOnly: true }),
    freezePlacement({ id: 'vent-rear', kind: 'vent', category: 'overhead', side: 'center', surface: 'ceiling', position: [0, 1.46, -7], bounds: [0.65, 0.08, 0.45], scale: [1.3, 0.12, 0.9] }),
    freezePlacement({ id: 'conduit-left', kind: 'cable-conduit', category: 'overhead', side: 'left', surface: 'interior', position: [-3.05, 1.12, 0], bounds: [0.06, 0.06, 2.5], scale: [0.12, 0.12, 5] }),
    freezePlacement({ id: 'conduit-right', kind: 'cable-conduit', category: 'overhead', side: 'right', surface: 'interior', position: [3.05, 1.12, 0], bounds: [0.06, 0.06, 2.5], scale: [0.12, 0.12, 5] }),
    freezePlacement({ id: 'route-diagram', kind: 'route-map', category: 'wall', side: 'left', surface: 'wall', position: [-3.38, 0.18, 5], bounds: [0.08, 0.42, 0.72], rotation: [0, Math.PI / 2, 0], scale: [1.44, 0.84, 0.08] }),
    freezePlacement({ id: 'warning-plate', kind: 'warning-label', category: 'wall', side: 'right', surface: 'wall', position: [3.38, 0.52, 2.8], bounds: [0.08, 0.22, 0.25], rotation: [0, -Math.PI / 2, 0], scale: [0.5, 0.44, 0.08], fullOnly: true }),
    freezePlacement({ id: 'emergency-case', kind: 'emergency-case', category: 'wall', side: 'right', surface: 'wall', position: [3.38, -0.2, -5], bounds: [0.08, 0.48, 0.55], rotation: [0, -Math.PI / 2, 0], scale: [1.1, 0.96, 0.08] }),
    freezePlacement({ id: 'utility-panel', kind: 'utility-panel', category: 'wall', side: 'left', surface: 'wall', position: [-3.38, -0.22, -5], bounds: [0.08, 0.5, 0.58], rotation: [0, Math.PI / 2, 0], scale: [1.16, 1, 0.08] }),
    freezePlacement({ id: 'speaker', kind: 'speaker', category: 'wall', side: 'right', surface: 'wall', position: [3.38, 0.76, -5], bounds: [0.08, 0.2, 0.28], rotation: [0, -Math.PI / 2, 0], scale: [0.56, 0.4, 0.08], fullOnly: true }),
    freezePlacement({ id: 'radiator-left', kind: 'radiator', category: 'seat', side: 'left', surface: 'seat', position: [-3.12, -1.34, 0], bounds: [0.15, 0.22, 1.1], scale: [0.3, 0.44, 2.2] }),
    freezePlacement({ id: 'radiator-right', kind: 'radiator', category: 'seat', side: 'right', surface: 'seat', position: [3.12, -1.34, 0], bounds: [0.15, 0.22, 1.1], scale: [0.3, 0.44, 2.2] }),
    freezePlacement({ id: 'seat-support-lf', kind: 'seat-support', category: 'seat', side: 'left', surface: 'seat', position: [-2.82, -1.48, 7.2], bounds: [0.08, 0.28, 0.08], scale: [0.16, 0.56, 0.16] }),
    freezePlacement({ id: 'seat-support-lr', kind: 'seat-support', category: 'seat', side: 'left', surface: 'seat', position: [-2.82, -1.48, -7.2], bounds: [0.08, 0.28, 0.08], scale: [0.16, 0.56, 0.16] }),
    freezePlacement({ id: 'seat-support-rf', kind: 'seat-support', category: 'seat', side: 'right', surface: 'seat', position: [2.82, -1.48, 7.2], bounds: [0.08, 0.28, 0.08], scale: [0.16, 0.56, 0.16] }),
    freezePlacement({ id: 'seat-support-rr', kind: 'seat-support', category: 'seat', side: 'right', surface: 'seat', position: [2.82, -1.48, -7.2], bounds: [0.08, 0.28, 0.08], scale: [0.16, 0.56, 0.16] }),
    freezePlacement({ id: 'seat-divider-lf', kind: 'seat-divider', category: 'seat', side: 'left', surface: 'seat', position: [-2.82, -1.08, 8.4], bounds: [0.04, 0.2, 0.04], scale: [0.08, 0.4, 0.08] }),
    freezePlacement({ id: 'seat-divider-lr', kind: 'seat-divider', category: 'seat', side: 'left', surface: 'seat', position: [-2.82, -1.08, -8.4], bounds: [0.04, 0.2, 0.04], scale: [0.08, 0.4, 0.08] }),
    freezePlacement({ id: 'seat-divider-rf', kind: 'seat-divider', category: 'seat', side: 'right', surface: 'seat', position: [2.82, -1.08, 8.4], bounds: [0.04, 0.2, 0.04], scale: [0.08, 0.4, 0.08] }),
    freezePlacement({ id: 'seat-divider-rr', kind: 'seat-divider', category: 'seat', side: 'right', surface: 'seat', position: [2.82, -1.08, -8.4], bounds: [0.04, 0.2, 0.04], scale: [0.08, 0.4, 0.08] })
]);

const TRACE_PLACEMENTS = Object.freeze([
    freezePlacement({ id: 'case-left', kind: 'suitcase', category: 'seat', side: 'left', surface: 'seat', position: [-2.82, -0.92, 8.2], bounds: [0.34, 0.3, 0.48], scale: [0.68, 0.6, 0.96], fullOnly: true }),
    freezePlacement({ id: 'paper-right', kind: 'newspaper', category: 'seat', side: 'right', surface: 'seat', position: [2.82, -1.12, -8.4], bounds: [0.28, 0.02, 0.4], rotation: [0, 0.16, 0], scale: [0.56, 0.04, 0.8], fullOnly: true }),
    freezePlacement({ id: 'flask-left', kind: 'flask', category: 'seat', side: 'left', surface: 'seat', position: [-2.82, -1, -8.1], bounds: [0.12, 0.28, 0.12], scale: [0.24, 0.56, 0.24], fullOnly: true }),
    freezePlacement({ id: 'repair-tag', kind: 'repair-tag', category: 'overhead', side: 'right', surface: 'interior', position: [2.55, 0.78, 10.5], bounds: [0.18, 0.02, 0.25], scale: [0.36, 0.04, 0.5], fullOnly: true }),
    freezePlacement({ id: 'leak-patch', kind: 'leak-patch', category: 'overhead', side: 'right', surface: 'ceiling', position: [2.4, 1.4, -2.8], bounds: [0.22, 0.03, 0.3], rotation: [0, 0.08, 0], scale: [0.44, 0.06, 0.6], fullOnly: true })
]);

const TRACE_VARIANTS = Object.freeze([
    Object.freeze([0, 1, 3]),
    Object.freeze([1, 2, 4]),
    Object.freeze([0, 2, 3, 4]),
    Object.freeze([0, 1, 2, 3, 4])
]);

const themePart = (id, position, scale) => Object.freeze({
    id,
    position: Object.freeze(position),
    rotation: Object.freeze([0, 0, 0]),
    scale: Object.freeze(scale)
});

const THEME_DEFINITIONS = Object.freeze({
    'gallery-archive': Object.freeze({
        label: 'ARCHIVE / PROOFS',
        detail: 'SELECTED WORK / FOUR RECORDS',
        parts: Object.freeze([
            themePart('proof-panel', [0, 0.42, 0.08], [1.8, 1.25, 0.12]),
            themePart('archive-drawers', [0, -0.48, 0.22], [1.65, 0.72, 0.42]),
            themePart('print-case', [0.68, -0.98, 0.36], [0.7, 0.32, 0.65]),
            themePart('clip-rail', [-0.05, 0.78, 0.2], [1.5, 0.08, 0.08]),
            themePart('print-envelope-a', [-0.45, 0.2, 0.24], [0.42, 0.5, 0.04]),
            themePart('print-envelope-b', [0.35, 0.12, 0.24], [0.48, 0.58, 0.04])
        ])
    }),
    'studio-engineering': Object.freeze({
        label: 'SYSTEMS / MAINTENANCE',
        detail: 'WORKFLOWS / SYSTEMS / DELIVERY',
        parts: Object.freeze([
            themePart('diagnostic-terminal', [0, 0.2, 0.2], [1.7, 1.35, 0.36]),
            themePart('tool-drawer', [0.5, -0.7, 0.28], [0.72, 0.55, 0.56]),
            themePart('cable-reel', [-0.62, -0.75, 0.3], [0.5, 0.5, 0.28]),
            themePart('wiring-diagram', [0.15, 0.36, 0.4], [1.1, 0.7, 0.04]),
            themePart('removed-panel', [-0.62, -0.28, 0.34], [0.46, 0.62, 0.08]),
            themePart('inspection-log', [0.62, 0.55, 0.42], [0.34, 0.48, 0.04])
        ])
    }),
    'about-journey': Object.freeze({
        label: 'ROUTE / JOURNEY',
        detail: `${PORTFOLIO_EDUCATION[0].period} / ${PORTFOLIO_EXPERIENCE[0].period}`,
        parts: Object.freeze([
            themePart('route-timeline', [0, 0.45, 0.08], [1.9, 1.15, 0.12]),
            themePart('travel-case-large', [0.45, -0.76, 0.34], [0.82, 0.6, 0.62]),
            themePart('travel-case-small', [-0.52, -0.93, 0.3], [0.64, 0.38, 0.48]),
            themePart('city-marker-a', [-0.55, 0.4, 0.24], [0.18, 0.18, 0.04]),
            themePart('city-marker-b', [0.42, 0.08, 0.24], [0.18, 0.18, 0.04]),
            themePart('travel-journal', [0.05, -0.42, 0.46], [0.5, 0.08, 0.7])
        ])
    }),
    'contact-communications': Object.freeze({
        label: 'SIGNALS / MAIL',
        detail: 'EMAIL / UPWORK / LINKEDIN',
        parts: Object.freeze([
            themePart('radio-console', [0, 0.18, 0.2], [1.7, 1.25, 0.36]),
            themePart('mail-slots', [0.46, -0.62, 0.28], [0.72, 0.62, 0.48]),
            themePart('telephone', [-0.64, -0.45, 0.34], [0.62, 0.24, 0.28]),
            themePart('dispatch-log', [0.48, 0.46, 0.42], [0.42, 0.54, 0.04]),
            themePart('waiting-envelope-a', [-0.36, -0.86, 0.48], [0.44, 0.08, 0.3]),
            themePart('wiring-board', [-0.5, 0.42, 0.4], [0.5, 0.65, 0.04])
        ])
    })
});

const createTheme = (carriageConfig) => {
    const destination = carriageConfig.destination;
    const kind = CARRIAGE_FURNISHING_THEME_BY_ROOM[destination?.roomId];
    if (!kind) return null;
    const definition = THEME_DEFINITIONS[kind];

    const side = destination.side === 'left' ? 'right' : 'left';
    const direction = side === 'left' ? -1 : 1;
    return Object.freeze({
        id: `${kind}-zone`,
        kind,
        placement: freezePlacement({
            id: `${kind}-anchor`,
            kind: 'theme-zone',
            category: 'wall',
            side,
            surface: 'wall',
            position: [direction * 3.22, -0.22, -5],
            bounds: [0.85, 1.15, 1.15],
            rotation: [0, direction > 0 ? -Math.PI / 2 : Math.PI / 2, 0]
        }),
        parts: definition.parts,
        label: definition.label,
        detail: definition.detail
    });
};

export const estimateCarriageFurnishingInstances = (furnishing, lowDetail) => {
    const shared = furnishing.shared.reduce((total, item) => {
        if (item.kind === 'rack') return total + 4;
        if (item.kind === 'strap-row') return total + 8;
        return total + 1;
    }, 0);
    const themeParts = furnishing.theme
        ? (lowDetail ? 1 : furnishing.theme.parts.length)
        : 0;
    const themeText = furnishing.theme ? (lowDetail ? 1 : 2) : 0;

    return shared + furnishing.traces.length + themeParts + themeText;
};

export const getCarriageFurnishingConfig = (carriageConfig, {
    length = 32,
    lowDetail = false
} = {}) => {
    const door = carriageConfig.doors?.[0] ?? null;
    const display = getCarriageNumberDisplayLayout(length, 3.5, 0.14);
    const displayRanges = [{
        side: 'right',
        centerZ: display.position[2],
        halfZ: display.width / 2
    }];
    const context = { length, door, displayRanges };
    const keep = (item) => (
        (!lowDetail || !item.fullOnly)
        && isFurnishingPlacementClear(item, context)
    );
    const theme = createTheme(carriageConfig);
    const variant = TRACE_VARIANTS[
        Math.abs(carriageConfig.segmentIndex ?? 0) % TRACE_VARIANTS.length
    ];
    const traces = variant.map((index) => TRACE_PLACEMENTS[index]);

    return Object.freeze({
        shared: Object.freeze(SHARED_PLACEMENTS.filter(keep)),
        traces: Object.freeze(lowDetail ? [] : traces.filter(keep)),
        theme: theme && isFurnishingPlacementClear(theme.placement, context)
            ? theme
            : null
    });
};
```

- [ ] **Step 4: Run the configuration tests and verify GREEN**

```bash
node --test tests/carriageFurnishingConfig.test.js tests/carriageFurnishingLayout.test.js
```

Expected: all configuration and clearance tests pass.

- [ ] **Step 5: Commit the furnishing data model**

```bash
git add src/config/carriageFurnishingConfig.js tests/carriageFurnishingConfig.test.js
git commit -m "feat: define deterministic carriage furnishings"
```

---

### Task 3: Shared Three.js Furnishing Resources

**Files:**
- Create: `src/components/canvas/train/carriageFurnishingResources.js`
- Create: `tests/carriageFurnishingResources.test.js`

**Interfaces:**
- Consumes: `TRAIN_LINE_COLORS`.
- Produces: `createCarriageFurnishingResources()` and `disposeCarriageFurnishingResources(resources)`.
- Resource shape: `{ geometries: { box, cylinder, torus }, materials: { paper, paperDark, outline } }`.

- [ ] **Step 1: Write failing lifecycle tests**

Create `tests/carriageFurnishingResources.test.js`:

```js
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';

import {
    createCarriageFurnishingResources,
    disposeCarriageFurnishingResources
} from '../src/components/canvas/train/carriageFurnishingResources.js';

test('creates one shared primitive and material set', () => {
    const resources = createCarriageFurnishingResources();
    assert.equal(resources.geometries.box instanceof THREE.BoxGeometry, true);
    assert.equal(resources.geometries.cylinder instanceof THREE.CylinderGeometry, true);
    assert.equal(resources.geometries.torus instanceof THREE.TorusGeometry, true);
    assert.equal(resources.materials.paper instanceof THREE.MeshBasicMaterial, true);
    assert.equal(resources.materials.outline.wireframe, true);
    disposeCarriageFurnishingResources(resources);
});

test('disposes every owned geometry and material exactly once', () => {
    const resources = createCarriageFurnishingResources();
    const owned = [
        ...Object.values(resources.geometries),
        ...Object.values(resources.materials)
    ];
    const calls = new Map(owned.map((resource) => [resource, 0]));
    owned.forEach((resource) => {
        resource.dispose = () => calls.set(resource, calls.get(resource) + 1);
    });

    disposeCarriageFurnishingResources(resources);
    owned.forEach((resource) => assert.equal(calls.get(resource), 1));
});
```

- [ ] **Step 2: Run the resource tests and verify RED**

```bash
node --test tests/carriageFurnishingResources.test.js
```

Expected: FAIL with `ERR_MODULE_NOT_FOUND`.

- [ ] **Step 3: Implement the resource factory and disposer**

Create `src/components/canvas/train/carriageFurnishingResources.js`:

```js
import * as THREE from 'three';
import { TRAIN_LINE_COLORS } from './trainLineStyle.js';

export const createCarriageFurnishingResources = () => ({
    geometries: {
        box: new THREE.BoxGeometry(1, 1, 1),
        cylinder: new THREE.CylinderGeometry(0.5, 0.5, 1, 8),
        torus: new THREE.TorusGeometry(0.5, 0.09, 5, 12)
    },
    materials: {
        paper: new THREE.MeshBasicMaterial({ color: TRAIN_LINE_COLORS.paper }),
        paperDark: new THREE.MeshBasicMaterial({ color: TRAIN_LINE_COLORS.paperDark }),
        outline: new THREE.MeshBasicMaterial({
            color: TRAIN_LINE_COLORS.ink,
            wireframe: true
        })
    }
});

export const disposeCarriageFurnishingResources = (resources) => {
    Object.values(resources.geometries).forEach((geometry) => geometry.dispose());
    Object.values(resources.materials).forEach((material) => material.dispose());
};
```

- [ ] **Step 4: Run the resource tests and verify GREEN**

```bash
node --test tests/carriageFurnishingResources.test.js
```

Expected: 2 passing tests, 0 failures.

- [ ] **Step 5: Commit the resource lifecycle**

```bash
git add src/components/canvas/train/carriageFurnishingResources.js tests/carriageFurnishingResources.test.js
git commit -m "feat: add shared carriage furnishing resources"
```

---

### Task 4: Instanced Shared Fixtures and Passenger Traces

**Files:**
- Create: `src/components/canvas/train/FurnishingInstanceBatch.jsx`
- Create: `src/components/canvas/train/SharedCarriageFixtures.jsx`
- Create: `src/components/canvas/train/PassengerTraces.jsx`
- Create: `tests/carriageFurnishingComponents.test.js`

**Interfaces:**
- Consumes: validated `shared` and `traces` placement arrays plus manager-owned resources.
- Produces: `FurnishingInstanceBatch`, `SharedCarriageFixtures`, and `PassengerTraces` React components.
- `FurnishingInstanceBatch` props: `{ items, geometry, material, outlineMaterial }`.

- [ ] **Step 1: Write failing component-structure tests**

Create `tests/carriageFurnishingComponents.test.js`:

```js
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (file) => readFile(path.join(root, file), 'utf8');

const batchSource = await read('src/components/canvas/train/FurnishingInstanceBatch.jsx').catch(() => '');
const fixturesSource = await read('src/components/canvas/train/SharedCarriageFixtures.jsx').catch(() => '');
const tracesSource = await read('src/components/canvas/train/PassengerTraces.jsx').catch(() => '');

test('renders repeated furnishings through non-raycast instanced batches', () => {
    assert.match(batchSource, /<instancedMesh/);
    assert.match(batchSource, /raycast=\{DISABLED_RAYCAST\}/);
    assert.match(batchSource, /setMatrixAt/);
    assert.doesNotMatch(batchSource, /onClick|onPointerOver|onPointerEnter/);
});

test('uses one frame callback for both strap roots and none for static traces', () => {
    assert.equal((fixturesSource.match(/useFrame\(/g) ?? []).length, 1);
    assert.match(fixturesSource, /leftStrapRef/);
    assert.match(fixturesSource, /rightStrapRef/);
    assert.doesNotMatch(tracesSource, /useFrame\(/);
});

test('does not allocate Three.js objects inside the fixture frame callback', () => {
    const frameBody = fixturesSource.slice(fixturesSource.indexOf('useFrame('));
    assert.doesNotMatch(frameBody, /new THREE\./);
    assert.doesNotMatch(frameBody, /new Array|Array\.from/);
});
```

- [ ] **Step 2: Run component tests and verify RED**

```bash
node --test tests/carriageFurnishingComponents.test.js
```

Expected: three failures because the component files are absent.

- [ ] **Step 3: Implement the reusable instance batch**

Create `src/components/canvas/train/FurnishingInstanceBatch.jsx`:

```jsx
import { useLayoutEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';

export const DISABLED_RAYCAST = () => null;

const FurnishingInstanceBatch = ({
    items,
    geometry,
    material,
    outlineMaterial
}) => {
    const fillRef = useRef();
    const outlineRef = useRef();
    const matrices = useMemo(() => items.map((item) => {
        const matrix = new THREE.Matrix4();
        const position = new THREE.Vector3(...item.position);
        const quaternion = new THREE.Quaternion().setFromEuler(
            new THREE.Euler(...item.rotation)
        );
        const scale = new THREE.Vector3(...item.scale);
        return matrix.compose(position, quaternion, scale);
    }), [items]);

    useLayoutEffect(() => {
        matrices.forEach((matrix, index) => {
            fillRef.current?.setMatrixAt(index, matrix);
            outlineRef.current?.setMatrixAt(index, matrix);
        });
        if (fillRef.current) fillRef.current.instanceMatrix.needsUpdate = true;
        if (outlineRef.current) outlineRef.current.instanceMatrix.needsUpdate = true;
    }, [matrices]);

    if (items.length === 0) return null;

    return (
        <>
            <instancedMesh
                ref={fillRef}
                args={[geometry, material, items.length]}
                raycast={DISABLED_RAYCAST}
            />
            {outlineMaterial && (
                <instancedMesh
                    ref={outlineRef}
                    args={[geometry, outlineMaterial, items.length]}
                    raycast={DISABLED_RAYCAST}
                />
            )}
        </>
    );
};

export default FurnishingInstanceBatch;
```

- [ ] **Step 4: Implement shared fixtures with two damped strap roots**

Create `src/components/canvas/train/SharedCarriageFixtures.jsx` with these exact rendering rules:

```jsx
import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';

import FurnishingInstanceBatch from './FurnishingInstanceBatch';

const toPrimitive = (item) => ({
    ...item,
    geometry: 'box'
});

const expandFixture = (item) => {
    if (item.kind !== 'rack') return [item];
    const inward = item.side === 'left' ? 0.28 : -0.28;
    const supportZ = item.scale[2] * 0.42;
    return [
        item,
        {
            ...item,
            id: `${item.id}-rail`,
            position: [item.position[0] + inward, item.position[1] + 0.18, item.position[2]],
            scale: [0.08, 0.08, item.scale[2]]
        },
        {
            ...item,
            id: `${item.id}-support-a`,
            position: [item.position[0] + (inward * 0.5), item.position[1] + 0.08, item.position[2] - supportZ],
            scale: [0.08, 0.34, 0.08]
        },
        {
            ...item,
            id: `${item.id}-support-b`,
            position: [item.position[0] + (inward * 0.5), item.position[1] + 0.08, item.position[2] + supportZ],
            scale: [0.08, 0.34, 0.08]
        }
    ];
};

const StrapRow = ({ rootRef, placement, resources, lowDetail }) => {
    const { stems, handles, lowItems } = useMemo(() => {
        const zValues = [-3, -1, 1, 3];
        const nextStems = zValues.map((z, index) => ({
            id: `${placement.id}-stem-${index}`,
            position: [0, -0.17, z],
            rotation: [0, 0, 0],
            scale: [0.035, 0.34, 0.035]
        }));
        const nextHandles = zValues.map((z, index) => ({
            id: `${placement.id}-handle-${index}`,
            position: [0, -0.38, z],
            rotation: [0, 0, 0],
            scale: [0.22, 0.28, 0.06]
        }));
        return {
            stems: nextStems,
            handles: nextHandles,
            lowItems: [...nextStems, ...nextHandles]
        };
    }, [placement.id]);

    return (
        <group ref={rootRef} position={placement.position}>
            {lowDetail ? (
                <FurnishingInstanceBatch
                    items={lowItems}
                    geometry={resources.geometries.box}
                    material={resources.materials.paperDark}
                />
            ) : (
                <>
                    <FurnishingInstanceBatch
                        items={stems}
                        geometry={resources.geometries.cylinder}
                        material={resources.materials.paperDark}
                    />
                    <FurnishingInstanceBatch
                        items={handles}
                        geometry={resources.geometries.torus}
                        material={resources.materials.paper}
                    />
                </>
            )}
        </group>
    );
};

const SharedCarriageFixtures = ({ placements, resources, lowDetail }) => {
    const leftStrapRef = useRef();
    const rightStrapRef = useRef();
    const strapRows = placements.filter((item) => item.kind === 'strap-row');
    const primitives = useMemo(
        () => placements
            .filter((item) => item.kind !== 'strap-row')
            .flatMap(expandFixture)
            .map(toPrimitive),
        [placements]
    );
    const boxes = primitives.filter((item) => item.geometry === 'box');

    useFrame(({ clock }, delta) => {
        if (lowDetail) return;
        const blend = Math.min(1, delta * 8);
        const time = clock.getElapsedTime();
        if (leftStrapRef.current) {
            leftStrapRef.current.rotation.x += (
                (Math.sin(time * 0.72) * 0.012) - leftStrapRef.current.rotation.x
            ) * blend;
        }
        if (rightStrapRef.current) {
            rightStrapRef.current.rotation.x += (
                (Math.sin((time * 0.72) + 1.4) * 0.012) - rightStrapRef.current.rotation.x
            ) * blend;
        }
    });

    return (
        <group name="shared-carriage-fixtures">
            <FurnishingInstanceBatch
                items={boxes}
                geometry={resources.geometries.box}
                material={resources.materials.paper}
                outlineMaterial={resources.materials.outline}
            />
            {strapRows[0] && (
                <StrapRow
                    rootRef={leftStrapRef}
                    placement={strapRows[0]}
                    resources={resources}
                    lowDetail={lowDetail}
                />
            )}
            {strapRows[1] && (
                <StrapRow
                    rootRef={rightStrapRef}
                    placement={strapRows[1]}
                    resources={resources}
                    lowDetail={lowDetail}
                />
            )}
        </group>
    );
};

export default SharedCarriageFixtures;
```

- [ ] **Step 5: Implement static passenger traces**

Create `src/components/canvas/train/PassengerTraces.jsx`:

```jsx
import FurnishingInstanceBatch from './FurnishingInstanceBatch';

const PassengerTraces = ({ placements, resources }) => {
    return (
        <group name="passenger-traces">
            <FurnishingInstanceBatch
                items={placements}
                geometry={resources.geometries.box}
                material={resources.materials.paperDark}
                outlineMaterial={resources.materials.outline}
            />
        </group>
    );
};

export default PassengerTraces;
```

- [ ] **Step 6: Run component tests and verify GREEN**

```bash
node --test tests/carriageFurnishingComponents.test.js
```

Expected: 3 passing tests, 0 failures.

- [ ] **Step 7: Run focused lint and commit**

```bash
node node_modules/eslint/bin/eslint.js src/components/canvas/train/FurnishingInstanceBatch.jsx src/components/canvas/train/SharedCarriageFixtures.jsx src/components/canvas/train/PassengerTraces.jsx tests/carriageFurnishingComponents.test.js
git add src/components/canvas/train/FurnishingInstanceBatch.jsx src/components/canvas/train/SharedCarriageFixtures.jsx src/components/canvas/train/PassengerTraces.jsx tests/carriageFurnishingComponents.test.js
git commit -m "feat: render shared carriage fixtures"
```

Expected: ESLint exits with code 0; the commit contains only Task 4 files.

---

### Task 5: Four Signature Theme Bays

**Files:**
- Create: `src/components/canvas/train/CarriageThemeZone.jsx`
- Modify: `tests/carriageFurnishingComponents.test.js`

**Interfaces:**
- Consumes: `theme` from `getCarriageFurnishingConfig` and manager-owned resources.
- Produces: `CarriageThemeZone({ theme, resources, lowDetail })`.
- Theme kinds: `gallery-archive`, `studio-engineering`, `about-journey`, `contact-communications`.

- [ ] **Step 1: Add failing theme assertions**

Append to `tests/carriageFurnishingComponents.test.js`:

```js
const themeSource = await read('src/components/canvas/train/CarriageThemeZone.jsx').catch(() => '');

test('renders the centrally configured non-interactive signature bay', () => {
    assert.match(themeSource, /theme\.placement\.position/);
    assert.match(themeSource, /theme\.parts/);
    assert.match(themeSource, /theme\.label/);
    assert.match(themeSource, /theme\.detail/);
    assert.match(themeSource, /CabinSketch-Bold\.ttf/);
    assert.doesNotMatch(themeSource, /onClick|onPointerOver|onPointerEnter|useFrame/);
});

test('LOW detail renders only the primary silhouette and label', () => {
    assert.match(themeSource, /lowDetail \? parts\.slice\(0, 1\) : parts/);
});
```

- [ ] **Step 2: Run component tests and verify RED**

```bash
node --test tests/carriageFurnishingComponents.test.js
```

Expected: the two new tests fail because `CarriageThemeZone.jsx` is absent.

- [ ] **Step 3: Implement the renderer for the centrally configured theme manifests**

Create `src/components/canvas/train/CarriageThemeZone.jsx`:

```jsx
import { Text } from '@react-three/drei';
import FurnishingInstanceBatch, { DISABLED_RAYCAST } from './FurnishingInstanceBatch';
import { TRAIN_LINE_COLORS } from './trainLineStyle.js';

const CarriageThemeZone = ({ theme, resources, lowDetail }) => {
    if (!theme) return null;
    const parts = theme.parts ?? [];
    const visibleParts = lowDetail ? parts.slice(0, 1) : parts;

    return (
        <group
            name={`carriage-theme-${theme.kind}`}
            position={theme.placement.position}
            rotation={theme.placement.rotation}
        >
            <FurnishingInstanceBatch
                items={visibleParts}
                geometry={resources.geometries.box}
                material={resources.materials.paperDark}
                outlineMaterial={resources.materials.outline}
            />
            <Text
                position={[0, 0.95, 0.48]}
                fontSize={0.1}
                color={TRAIN_LINE_COLORS.ink}
                anchorX="center"
                font="/fonts/CabinSketch-Bold.ttf"
                raycast={DISABLED_RAYCAST}
            >
                {theme.label}
            </Text>
            {!lowDetail && (
                <Text
                    position={[0, 0.76, 0.48]}
                    fontSize={0.065}
                    color={TRAIN_LINE_COLORS.graphite}
                    anchorX="center"
                    font="/fonts/CabinSketch-Regular.ttf"
                    raycast={DISABLED_RAYCAST}
                >
                    {theme.detail}
                </Text>
            )}
        </group>
    );
};

export default CarriageThemeZone;
```

- [ ] **Step 4: Run component tests and focused lint**

```bash
node --test tests/carriageFurnishingComponents.test.js
node node_modules/eslint/bin/eslint.js src/components/canvas/train/CarriageThemeZone.jsx tests/carriageFurnishingComponents.test.js
```

Expected: all component tests pass and ESLint exits with code 0.

- [ ] **Step 5: Commit the destination themes**

```bash
git add src/components/canvas/train/CarriageThemeZone.jsx tests/carriageFurnishingComponents.test.js
git commit -m "feat: add project carriage theme bays"
```

---

### Task 6: Compose and Integrate the Furnishing Layer

**Files:**
- Create: `src/components/canvas/train/CarriageFurnishingLayer.jsx`
- Modify: `src/components/canvas/corridor/InfiniteCorridorManager.jsx`
- Modify: `src/components/canvas/corridor/CorridorSegment.jsx`
- Modify: `src/components/canvas/train/TrainCarriage.jsx`
- Modify: `tests/trainCarriage.test.js`
- Modify: `tests/carriageFurnishingComponents.test.js`

**Interfaces:**
- Consumes: `config`, `length`, `resources`, `lowDetail`.
- Produces: one `CarriageFurnishingLayer` mounted inside `CarriageMotionRig` for every route carriage.
- Prop chain: `InfiniteCorridorManager furnishingResources` → `CorridorSegment furnishingResources` → `TrainCarriage furnishingResources` → `CarriageFurnishingLayer resources`.

- [ ] **Step 1: Add failing integration assertions**

Append source reads and tests to `tests/trainCarriage.test.js`:

```js
const furnishingLayerSource = await readFile(
    path.join(projectRoot, 'src/components/canvas/train/CarriageFurnishingLayer.jsx'),
    'utf8'
).catch(() => '');
const corridorSegmentSource = await readFile(
    path.join(projectRoot, 'src/components/canvas/corridor/CorridorSegment.jsx'),
    'utf8'
);

test('owns shared furnishing resources at the corridor-manager lifecycle', () => {
    assert.match(corridorManagerSource, /createCarriageFurnishingResources/);
    assert.match(corridorManagerSource, /disposeCarriageFurnishingResources\(furnishingResources\)/);
    assert.match(corridorManagerSource, /furnishingResources=\{furnishingResources\}/);
});

test('mounts one furnishing layer inside the existing carriage motion rig', () => {
    const rigStart = carriageSource.indexOf('<CarriageMotionRig');
    const rigEnd = carriageSource.indexOf('</CarriageMotionRig>');
    const layerStart = carriageSource.indexOf('<CarriageFurnishingLayer');
    assert.ok(rigStart >= 0 && layerStart > rigStart && layerStart < rigEnd);
    assert.match(corridorSegmentSource, /furnishingResources=\{furnishingResources\}/);
    assert.match(furnishingLayerSource, /getCarriageFurnishingConfig/);
});

test('does not introduce furnishing camera, input, light, or pointer ownership', () => {
    const sources = [carriageSource, furnishingLayerSource].join('\n');
    assert.doesNotMatch(furnishingLayerSource, /useThree|camera|addEventListener/);
    assert.doesNotMatch(furnishingLayerSource, /pointLight|spotLight|directionalLight/);
    assert.doesNotMatch(furnishingLayerSource, /onClick|onPointer/);
    assert.match(sources, /CarriageFurnishingLayer/);
});
```

Append to `tests/carriageFurnishingComponents.test.js`:

```js
const layerSource = await read('src/components/canvas/train/CarriageFurnishingLayer.jsx').catch(() => '');

test('composes fixtures, traces, and exactly one optional theme', () => {
    assert.match(layerSource, /<SharedCarriageFixtures/);
    assert.match(layerSource, /<PassengerTraces/);
    assert.match(layerSource, /<CarriageThemeZone/);
    assert.match(layerSource, /getCarriageFurnishingConfig/);
});
```

- [ ] **Step 2: Run integration tests and verify RED**

```bash
node --test tests/trainCarriage.test.js tests/carriageFurnishingComponents.test.js
```

Expected: the new integration assertions fail because the layer and prop chain are absent.

- [ ] **Step 3: Implement the composition boundary**

Create `src/components/canvas/train/CarriageFurnishingLayer.jsx`:

```jsx
import { useMemo } from 'react';
import { getCarriageFurnishingConfig } from '../../../config/carriageFurnishingConfig.js';
import SharedCarriageFixtures from './SharedCarriageFixtures';
import PassengerTraces from './PassengerTraces';
import CarriageThemeZone from './CarriageThemeZone';

const CarriageFurnishingLayer = ({
    config,
    length,
    resources,
    lowDetail
}) => {
    const furnishing = useMemo(() => getCarriageFurnishingConfig(config, {
        length,
        lowDetail
    }), [config, length, lowDetail]);

    if (!resources) return null;

    return (
        <group name="carriage-furnishing-layer">
            <SharedCarriageFixtures
                placements={furnishing.shared}
                resources={resources}
                lowDetail={lowDetail}
            />
            <PassengerTraces
                placements={furnishing.traces}
                resources={resources}
            />
            <CarriageThemeZone
                theme={furnishing.theme}
                resources={resources}
                lowDetail={lowDetail}
            />
        </group>
    );
};

export default CarriageFurnishingLayer;
```

- [ ] **Step 4: Add manager resource ownership**

In `InfiniteCorridorManager.jsx`, add imports:

```js
import {
    createCarriageFurnishingResources,
    disposeCarriageFurnishingResources
} from '../train/carriageFurnishingResources.js';
```

Immediately after `floorMaterials`, create and dispose the furnishing resources:

```js
const furnishingResources = useMemo(() => (
    TRAIN_ROUTE_ENABLED ? createCarriageFurnishingResources() : null
), []);

useEffect(() => () => {
    if (furnishingResources) {
        disposeCarriageFurnishingResources(furnishingResources);
    }
}, [furnishingResources]);
```

Pass `furnishingResources={furnishingResources}` to every `CorridorSegment`.

- [ ] **Step 5: Thread resources through segment and carriage**

Add `furnishingResources` to the `CorridorSegment` props and pass it to `TrainCarriage`:

```jsx
<TrainCarriage
    zStart={zOffset}
    length={SEGMENT_LENGTH}
    config={carriageConfig}
    journeyPhase={journey?.phase}
    movementFactor={journey?.movementFactor}
    activeDestinationId={journey?.activeDestinationId}
    openConnectionIds={journey?.openConnectionIds}
    onJourneyIntent={onJourneyIntent}
    onDestinationDoorRequest={onDestinationDoorRequest}
    onConnectionDoorOpen={onConnectionDoorOpen}
    floorMaterials={floorMaterials}
    furnishingResources={furnishingResources}
    lowDetail={lowDetail}
/>
```

Add `furnishingResources` to `TrainCarriage` props, import `CarriageFurnishingLayer`, and mount it immediately after `LineArtCarriageFloor` inside `CarriageMotionRig`:

```jsx
<CarriageFurnishingLayer
    config={config}
    length={length}
    resources={furnishingResources}
    lowDetail={lowDetail}
/>
```

- [ ] **Step 6: Run integration, full tests, and production build**

Use a compatible Node runtime, then run:

```bash
node --test tests/carriageFurnishingLayout.test.js tests/carriageFurnishingConfig.test.js tests/carriageFurnishingResources.test.js tests/carriageFurnishingComponents.test.js tests/trainCarriage.test.js tests/trainConnectionDoors.test.js tests/trainJourney.test.js
node --test
node node_modules/vite/bin/vite.js build
```

Expected: all focused tests pass, the complete suite reports 0 failures, and Vite exits with code 0. The existing large-chunk warning is acceptable; new compile or runtime warnings are not.

- [ ] **Step 7: Run focused lint and commit integration**

```bash
node node_modules/eslint/bin/eslint.js src/components/canvas/train/CarriageFurnishingLayer.jsx src/components/canvas/train/FurnishingInstanceBatch.jsx src/components/canvas/train/SharedCarriageFixtures.jsx src/components/canvas/train/PassengerTraces.jsx src/components/canvas/train/CarriageThemeZone.jsx src/components/canvas/train/carriageFurnishingResources.js src/config/carriageFurnishingConfig.js src/utils/trainCarriageGeometry.js tests/carriageFurnishingLayout.test.js tests/carriageFurnishingConfig.test.js tests/carriageFurnishingResources.test.js tests/carriageFurnishingComponents.test.js
git add src/components/canvas/train/CarriageFurnishingLayer.jsx src/components/canvas/corridor/InfiniteCorridorManager.jsx src/components/canvas/corridor/CorridorSegment.jsx src/components/canvas/train/TrainCarriage.jsx tests/trainCarriage.test.js tests/carriageFurnishingComponents.test.js
git commit -m "feat: integrate carriage furnishing layer"
```

Expected: focused lint exits with code 0 and the commit contains only the integration files listed above.

---

### Task 7: Visual, Clearance, LOW, and Interaction Acceptance

**Files:**
- Create: `docs/evidence/carriage-furnishing/README.md`
- Create after browser capture: `docs/evidence/carriage-furnishing/desktop-gallery-entrance.png`
- Create after browser capture: `docs/evidence/carriage-furnishing/desktop-gallery-center.png`
- Create after browser capture: `docs/evidence/carriage-furnishing/desktop-gallery-side-door.png`
- Create after browser capture: `docs/evidence/carriage-furnishing/desktop-gallery-connection-closed.png`
- Create after browser capture: `docs/evidence/carriage-furnishing/desktop-gallery-connection-open.png`
- Create after browser capture: `docs/evidence/carriage-furnishing/mobile-gallery-entrance.png`
- Create after browser capture: `docs/evidence/carriage-furnishing/mobile-gallery-center.png`
- Create after browser capture: `docs/evidence/carriage-furnishing/mobile-gallery-side-door.png`
- Create after browser capture: `docs/evidence/carriage-furnishing/mobile-gallery-connection-closed.png`
- Create after browser capture: `docs/evidence/carriage-furnishing/mobile-gallery-connection-open.png`
- Create after browser capture: `docs/evidence/carriage-furnishing/desktop-studio-theme.png`
- Create after browser capture: `docs/evidence/carriage-furnishing/desktop-about-theme.png`
- Create after browser capture: `docs/evidence/carriage-furnishing/desktop-contact-theme.png`
- Create after browser capture: `docs/evidence/carriage-furnishing/carriage-low.png`

**Interfaces:**
- Consumes: the completed integrated furnishing feature.
- Produces: reproducible acceptance evidence and final verification results; no application API.

- [ ] **Step 1: Start the production-like preview with the required Node runtime**

```bash
node node_modules/vite/bin/vite.js build
node node_modules/vite/bin/vite.js preview --host 127.0.0.1 --port 4173
```

Expected: build exits with code 0 and preview serves `http://127.0.0.1:4173/`.

- [ ] **Step 2: Capture desktop and mobile route-clearance views**

Using the in-app browser at `http://127.0.0.1:4173/`, capture the Gallery carriage on desktop and at a 390 × 844 mobile viewport from the entrance, centre seating bay, side-door approach, closed connection door, and opened connection path. Save the ten images under the exact `desktop-gallery-*` and `mobile-gallery-*` paths listed in this task.

Then capture the Studio, About, and Contact theme bays on desktop under the three exact `desktop-*-theme.png` paths. This is the expansion check after the Gallery pilot: if Gallery fails clearance or interaction acceptance, stop and correct the shared layer before accepting the other three themes.

For each full-detail carriage, verify all of these conditions before capturing:

- the central aisle is unobstructed;
- the side door and both connection zones are unobstructed;
- no fixture intersects a window, route board, or carriage-number board;
- the shared racks, vents, wall equipment, and passenger traces are visible;
- only the matching theme bay is visible;
- theme objects and traces do not respond to pointer hover or block a door click;
- the camera path and train suspension remain unchanged.

- [ ] **Step 3: Capture the existing LOW-tier fallback without adding a query override**

Open the same production preview in a device or browser profile that the existing `PerformanceContext` detects as `LOW`; verify the visible performance-tier label reports `LOW` before capturing `carriage-low.png`. Do not add a new URL-query quality controller for this evidence step.

Verify racks, major vents, one utility panel, seating detail, one static strap row, and one theme silhouette remain while loose traces, secondary theme parts, the second strap row, and strap motion are absent.

- [ ] **Step 4: Record acceptance evidence**

Create `docs/evidence/carriage-furnishing/README.md`:

```markdown
# Carriage Furnishing Acceptance Evidence

Verified against the approved design on 2026-08-05.

## Captures

- `desktop-gallery-entrance.png` — desktop entrance clearance.
- `desktop-gallery-center.png` — desktop centre-bay composition.
- `desktop-gallery-side-door.png` — desktop side-door clearance and Gallery archive bay.
- `desktop-gallery-connection-closed.png` — desktop closed connection-door structure.
- `desktop-gallery-connection-open.png` — desktop open connection path.
- `mobile-gallery-entrance.png` — mobile entrance clearance.
- `mobile-gallery-center.png` — mobile centre-bay composition.
- `mobile-gallery-side-door.png` — mobile side-door clearance and Gallery archive bay.
- `mobile-gallery-connection-closed.png` — mobile closed connection-door structure.
- `mobile-gallery-connection-open.png` — mobile open connection path.
- `desktop-studio-theme.png` — Studio engineering bay.
- `desktop-about-theme.png` — About journey bay.
- `desktop-contact-theme.png` — Contact communications bay.
- `carriage-low.png` — LOW-detail silhouettes, one static strap row, and no loose traces.

## Acceptance Results

- Central aisle clear: PASS
- Side-door paths clear: PASS
- Connection zones clear: PASS
- Window and display intersections absent: PASS
- Gallery theme isolated to carriage 01: PASS
- Studio theme isolated to carriage 02: PASS
- About theme isolated to carriage 03: PASS
- Contact theme isolated to carriage 04: PASS
- Non-interactive props do not block door raycasts: PASS
- LOW detail preserves large silhouettes and removes small clutter: PASS
- Desktop and mobile entrance/centre/side-door/connection views: PASS
- Camera, route, room, floor, window, audio, and door behavior unchanged: PASS
```

- [ ] **Step 5: Run the final verification gate**

```bash
node --test
node node_modules/eslint/bin/eslint.js src/components/canvas/train/CarriageFurnishingLayer.jsx src/components/canvas/train/FurnishingInstanceBatch.jsx src/components/canvas/train/SharedCarriageFixtures.jsx src/components/canvas/train/PassengerTraces.jsx src/components/canvas/train/CarriageThemeZone.jsx src/components/canvas/train/carriageFurnishingResources.js src/config/carriageFurnishingConfig.js src/utils/trainCarriageGeometry.js tests/carriageFurnishingLayout.test.js tests/carriageFurnishingConfig.test.js tests/carriageFurnishingResources.test.js tests/carriageFurnishingComponents.test.js
node node_modules/vite/bin/vite.js build
git diff --check
```

Expected: complete test suite has 0 failures, focused ESLint has 0 errors, production build exits 0, and `git diff --check` prints nothing.

- [ ] **Step 6: Commit acceptance evidence**

```bash
git add docs/evidence/carriage-furnishing/
git commit -m "docs: record carriage furnishing acceptance"
```

The feature is complete only after the final verification commands and every evidence result pass without changing the approved camera, route, or room behavior.
