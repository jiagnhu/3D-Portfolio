# Continuous Carriage Furnishing Design

**Status:** Approved design  
**Date:** 2026-08-05  
**Scope:** Shared furnishings and restrained theme dressing for the continuous train route

## 1. Objective

Make every route carriage feel occupied, functional, and lived-in without turning the train back into an exhibition corridor. The result must preserve the approved monochrome line-art style, the existing camera path, the central aisle, both kinds of doors, the moving window system, and the current train lifecycle.

The visual mix is:

- 60% believable long-distance train facilities;
- 25% restrained post-apocalyptic travel traces;
- 15% portfolio-related environmental storytelling.

The four project carriages share one recognizable train interior. Each project carriage then receives one compact signature zone associated with its existing destination. Route carriages beyond the four project stops use the shared layer only.

## 2. Existing Systems to Preserve

The furnishing work extends the existing `TrainCarriage` rather than replacing it. The following remain authoritative:

- `TrainCarriage` shell, roof, ribs, windows, seating bays, displays, handrails, side-door portal, and inter-carriage door;
- `LineArtCarriageFloor` and its shared materials;
- `CarriageMotionRig` and the existing damped train suspension;
- `TrainJourneyController`, camera ownership, route progress, and room handoff;
- `TRAIN_DESTINATIONS` mapping for Gallery, Studio, About, and Contact;
- LOW-detail selection and the current three-segment mounting lifecycle.

No new camera controller, navigation state, room implementation, post-processing pass, GLB model, or external scene is part of this feature.

## 3. Chosen Composition

The approved composition is **one shared infrastructure layer plus one signature zone per project carriage**.

Approximately 70% of the furnishing vocabulary is reused across all carriages. The remaining 30% distinguishes the four project carriages. Theme dressing remains secondary to the side door and route information; it does not duplicate the content inside the destination rooms.

## 4. Shared Infrastructure Layer

### 4.1 Overhead equipment

Each carriage receives:

- modular luggage racks on both sides;
- two strap groups with four straps per side in full detail;
- ventilation grilles and ceiling inspection covers;
- a narrow cable conduit;
- one compact public-address speaker.

The luggage racks align with the carriage bays and stop before the side-door opening and both connection zones. The left and right strap groups may sway with two slightly different damped phases. Individual straps do not own separate frame loops.

### 4.2 Wall equipment

Each carriage receives a restrained selection of:

- a compact route diagram;
- railway warning and operating labels;
- an emergency hammer case;
- a small fire or first-aid cabinet;
- an electrical inspection panel;
- a low radiator or heating cover where the wall is solid.

Wall equipment must use solid wall panels or pillars. It may not overlap a window, side-door opening, route board, carriage-number board, or inter-carriage door.

### 4.3 Seating detail

The existing seating geometry remains in place. The furnishing layer adds visual structure rather than another seat system:

- seat and backrest divisions;
- end armrests;
- visible supports beneath the seats;
- a small number of wear lines and repaired seams.

### 4.4 Passenger and maintenance traces

Each carriage uses three to five non-interactive loose-prop arrangements chosen deterministically from:

- a suitcase or soft travel bag on a rack;
- a folded newspaper on a seat;
- a flask or water bottle near a seat edge;
- an abandoned ticket or luggage tag;
- a taped repair, inspection number, leak mark, or maintenance seal.

Loose objects never spawn in the aisle. Their selection is deterministic by carriage index so remounting a segment does not visibly reshuffle the scene.

## 5. Project-Carriage Signature Zones

### 5.1 Carriage 01 — Gallery archive bay

The Gallery carriage receives one project-archive bay containing:

- a contact-sheet or proofing panel;
- a shallow archive drawer unit;
- numbered film or print envelopes;
- a hanging clip rail;
- one closed camera or document case.

This bay communicates that work is being collected and reviewed. It does not show full project cards or repeat the Gallery room.

### 5.2 Carriage 02 — Studio engineering bay

The Studio carriage receives one maintenance and engineering bay containing:

- an old diagnostic terminal;
- an abstract system or wiring diagram;
- a compact tool drawer;
- a cable reel;
- one removed equipment panel and an inspection log.

The terminal remains static and non-interactive. Its graphics use line diagrams rather than animated application screens.

### 5.3 Carriage 03 — About journey bay

The About carriage receives one personal-journey bay containing:

- stacked travel cases with tags;
- a route timeline using confirmed education and work periods;
- tickets and city markers;
- a closed travel journal;
- a small set of personal travel labels.

The route timeline presents biography as a journey. It does not become a conventional résumé panel and does not invent dates or institutions.

### 5.4 Carriage 04 — Contact communications bay

The Contact carriage receives one railway communications bay containing:

- a radio set;
- an old telephone handset;
- mail-sorting slots;
- a signal or dispatch log;
- a small group of waiting envelopes;
- an abstract communications wiring board.

These props support the communication theme but remain non-interactive. The existing side door is still the only primary entrance to the Contact room.

## 6. Spatial Rules and Clearance Zones

Furnishings are placed in carriage-local coordinates and must pass shared clearance checks before rendering.

- **Central aisle:** no furnishing below `y = 0.6` may enter `|x| < 1.65`.
- **Floor props:** floor-level props must remain at `|x| >= 2.25` and sit on the shared floor height.
- **Side door:** on the door side, keep the full wall-to-aisle path clear for `2.1` units in both longitudinal directions from the configured door centre.
- **Connections:** keep the final `2.5` units at both carriage ends free of loose props and theme furniture.
- **Windows and displays:** wall fixtures use wall sections produced by `buildWallSections`; their bounds may not intersect window, display, or door bounds.
- **Camera safety:** hanging elements may not enter the centre camera envelope or hang below `y = 0.6` within the aisle-adjacent region.

Invalid optional placements are skipped instead of being shifted into an unverified position. Essential shared fixtures use explicit validated placements.

## 7. Component and Data Design

The feature is organized into four bounded units:

### `CarriageFurnishingLayer`

Mounted once inside the existing `CarriageMotionRig`. It receives the current carriage configuration, furnishing configuration, shared resources, and `lowDetail`. It composes the shared fixtures, passenger traces, and theme zone without owning route or camera state.

### `SharedCarriageFixtures`

Renders racks, strap groups, vents, speaker, wall equipment, and seating details. Repeated parts use instancing and shared geometry/material resources.

### `PassengerTraces`

Renders deterministic luggage and maintenance traces. All objects are non-interactive and excluded from raycasting.

### `CarriageThemeZone`

Selects exactly one theme by the existing destination `roomId`. Unknown or absent destinations render no theme zone and retain the shared layer.

### Central furnishing configuration

A dedicated configuration module records:

- the shared fixture density;
- deterministic prop variants;
- theme identity;
- local placement, rotation, and scale;
- full-detail and LOW-detail inclusion;
- clearance category.

Hard-coded placement data does not live inside the main `TrainCarriage` JSX. Portfolio text referenced by the About timeline comes from the centralized portfolio content rather than being copied into the furnishing configuration.

## 8. Rendering and Resource Lifecycle

- Repeated racks, straps, vents, supports, labels, and luggage families reuse geometry and material instances.
- Shared resources are created at the existing corridor-manager lifecycle level and passed into active carriage segments, following the shared floor-resource pattern.
- Full detail targets no more than 12 additional furnishing draw calls per active carriage.
- LOW detail targets no more than 6 additional furnishing draw calls per active carriage.
- The feature adds no real-time lights, shadow casters, post-processing passes, network-loaded models, or per-frame object allocation.
- Non-interactive furnishing meshes use a disabled raycast path so they cannot block side doors, connection doors, or route controls.
- At most one frame callback is introduced for the furnishing layer, updating the two strap-group roots with damped, low-amplitude motion.

## 9. LOW-Detail Behaviour

LOW mode preserves the large silhouettes that make the carriage feel occupied:

- luggage racks;
- major vents and one utility panel;
- seating divisions and supports;
- one primary object from the carriage signature zone.

LOW mode removes loose paper, most luggage, small labels, secondary theme props, and half of the straps. Strap motion may be disabled entirely while the straps retain a static resting pose.

## 10. Interaction and Accessibility

- Furnishings introduce no new click, hover, keyboard, or scroll interaction.
- The existing side door and inter-carriage door remain the only interactive carriage objects.
- Furnishing meshes do not enter the pointer hit chain.
- Existing accessible navigation continues to describe the rooms and route. Decorative props do not create redundant screen-reader controls.
- No new sounds are added in this scope; the current train ambience remains authoritative.

## 11. Failure and Fallback Behaviour

- Missing or unknown theme configuration falls back to shared fixtures only.
- A missing optional texture falls back to the shared monochrome paper-and-ink material; the carriage does not suspend on a new network request.
- A placement that fails clearance validation is omitted and reported by development tests.
- LOW-detail mode is always available as the performance fallback.
- Disabling the train-route feature continues to restore the existing legacy corridor without mounting furnishing components.

## 12. Verification Strategy

Automated checks must verify:

- all four destination IDs map to exactly one theme;
- route carriages without a destination still receive the shared layer;
- every configured placement passes the aisle, side-door, connection, window, and display clearance rules;
- non-interactive furnishing objects do not register pointer handlers or active raycasts;
- full and LOW configurations respect their draw-call and instance-count budgets;
- repeated geometry and materials are shared rather than recreated per prop;
- the furnishing layer is mounted inside the existing motion rig and introduces no camera or route controller;
- the existing test suite and production build remain green.

Visual checks cover desktop and mobile views at:

1. the entrance of a carriage;
2. the centre seating bay;
3. the side-door approach;
4. the closed connection door;
5. the open connection path;
6. LOW-detail mode.

Acceptance requires a clear central route, unobstructed doors, no window or display intersections, no unexplained floor blocks, no new input conflicts, and a visually coherent train across all four project carriages.

## 13. Implementation Sequence

1. Add shared resource and placement configuration with clearance tests.
2. Build the shared infrastructure and passenger-trace components.
3. Integrate the furnishing layer into the Gallery carriage as the pilot.
4. Validate camera clearance, door interaction, LOW mode, and performance.
5. Enable the shared layer for all route carriages.
6. Add the Studio, About, and Contact signature zones.
7. Run full automated and visual verification before accepting the feature.

This sequence proves the system in one carriage before applying it to every mounted segment, while keeping the existing train route fully reversible.
