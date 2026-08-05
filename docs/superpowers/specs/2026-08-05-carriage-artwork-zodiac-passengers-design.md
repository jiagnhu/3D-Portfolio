# Carriage Artwork and Zodiac Passenger Design

**Status:** Approved design  
**Date:** 2026-08-05  
**Scope:** Clickable carriage artwork and populated zodiac-character passenger scenes

**Approved implementation amendment:** After reviewing the first in-carriage 3D prototype, the user approved flat illustrated paper-cutout passengers. This supersedes only the passenger rendering choice below; density, deterministic placement, zodiac variety, restrained animation, interaction, clearance, LOW behaviour, and budgets remain unchanged.

**Approved passenger-art amendment:** Passenger illustrations contain no chairs or other furniture and sit directly on the existing facing train benches. Every source character uses one three-quarter side direction; side-dependent mirroring makes the two seat rows face inward. The shared source atlas retains restrained original color, while the carriage shader renders passengers in monochrome and slowly reveals only the hovered passenger's color. This is a cosmetic hover response with no click action or route state.

## 1. Objective

Make the continuous train feel inhabited and culturally layered while keeping the current monochrome carriage language readable. Each carriage gains clickable wall artwork and eight to twelve comic passengers whose heads are based on the Chinese zodiac.

The feature extends the approved carriage-furnishing layer. It does not replace the carriage shell, seats, route, doors, camera, rooms, audio, floor, windows, or outside environment.

Success means:

- each project carriage clearly reflects its current destination theme;
- the train feels full without blocking the aisle or doors;
- zodiac characters feel like varied people rather than twelve fixed mascots;
- wall thumbnails remain monochrome, while deliberate inspection reveals the original-color artwork;
- desktop, mobile, FULL, and LOW modes remain within explicit rendering budgets.

## 2. Confirmed Direction

Three rendering approaches were considered:

1. flat illustrated passenger cut-outs, with the strongest comic style and lowest cost but weak side views;
2. fully low-poly modular characters, with strong volume but higher part counts and less expressive faces;
3. modular three-dimensional bodies with illustrated zodiac heads, preserving depth while keeping a clear comic identity.

The final selected approach is **flat illustrated paper-cutout passengers**, using complete comic figures on shared transparent atlas planes. The figures retain readable depth through carriage placement, perspective, side-dependent rotation, and the existing train motion rather than through primitive body volume.

Theme association was considered at weak, medium, and strong levels. The selected **medium association** keeps approximately 70% of passengers as ordinary travellers and lets approximately 30% echo the current carriage through clothing, props, or activity.

Artwork color was considered as always monochrome, always muted duotone, or monochrome in the carriage with original color in the viewer. The selected treatment is **monochrome in the carriage and original color after opening the viewer**.

## 3. Existing Systems to Preserve

The following remain authoritative:

- `TrainCarriage`, its seating, wall sections, side-door portal, and inter-carriage door;
- `CarriageFurnishingLayer`, shared furnishing resources, and validated local-coordinate placements;
- `InfiniteCorridorManager` and its three-segment resource lifecycle;
- `TrainJourneyController`, route progress, camera ownership, and current scroll feel;
- `TRAIN_DESTINATIONS` and the Gallery, Studio, About, and Contact room mapping;
- `SceneContext` and the existing global overlay open/close contract;
- current FULL/LOW device selection;
- the monochrome paper-and-ink material language.

This feature introduces no second camera controller, alternate route state, new room, dialogue system, audio layer, real-time light, post-processing effect, GLB model, or runtime network dependency.

## 4. Wall Artwork Composition

### 4.1 Density and selection

Each destination carriage renders three to five clickable wall images in FULL mode:

- exactly one destination-theme poster;
- two to four cultural images selected from the approved public-domain art and calligraphy library.

LOW mode renders two to three images and always keeps the destination-theme poster when one exists.

Route carriages without a destination do not invent a project theme. They render three to five cultural images in FULL mode or two to three in LOW mode.

Selection is deterministic from `segmentIndex`. Remounting the same carriage produces the same images, while an index offset prevents adjacent active carriages from presenting the same sequence.

### 4.2 Destination-theme posters

The four project-owned posters are composed from current centralized portfolio content rather than copied text inside a rendering component:

- **Gallery:** a contact-sheet composition derived from current portfolio project identities;
- **Studio:** an engineering and workflow diagram derived from current system-project themes;
- **About:** a travel and career-route composition derived from confirmed portfolio biography data;
- **Contact:** a communications and signal composition derived from current contact channels.

Each poster has an original-color local asset for the viewer and a generated monochrome thumbnail for the carriage. The poster is an environmental preview only; opening it does not navigate into the destination room or expose project metadata.

### 4.3 Cultural artwork library

The initial public-domain image library contains:

- Leonardo da Vinci, *Mona Lisa*;
- Johannes Vermeer, *Girl with a Pearl Earring*;
- Claude Monet, *Impression, Sunrise*;
- Vincent van Gogh, *The Starry Night*;
- Katsushika Hokusai, *The Great Wave off Kanagawa*;
- Edvard Munch, the 1893 version of *The Scream*;
- Zhang Zeduan, a selected crop from *Along the River During the Qingming Festival*;
- Wang Ximeng, a selected crop from *A Thousand Li of Rivers and Mountains*.

Every image entry records a stable identifier, local full-image path, monochrome thumbnail or atlas coordinates, creator, work date, source URL, rights status, accessible name, and aspect ratio. Only entries marked `project-owned` or `public-domain` may be returned by the production selector.

The initial calligraphy set uses newly rendered local image assets for these public-domain classical excerpts:

- `群贤毕至，少长咸集`;
- `行到水穷处，坐看云起时`;
- `长风破浪会有时，直挂云帆济沧海`;
- `路漫漫其修远兮，吾将上下而求索`.

The implementation renders these excerpts into local image assets. It does not copy a modern calligrapher's scan or require a Chinese web font at runtime. The enlarged calligraphy images preserve their ink and paper color rather than artificially adding color.

### 4.4 In-carriage treatment

All wall thumbnails use black, white, and high-contrast gray through a prepared image atlas. Frames use the existing shared paper-and-ink materials. The artwork sits only on validated solid wall sections and may not intersect windows, route displays, carriage numbers, side doors, or connection zones.

The complete frame, image plane, and pointer target stay within the placement bounds used by the clearance validator. Invalid optional placements are omitted rather than shifted to an unverified location.

## 5. Artwork Interaction and Viewer

Every rendered artwork frame is clickable. It is the only new three-dimensional object family with an active raycast. Pointer events stop at the selected frame and cannot fall through to a door behind it.

Clicking a frame opens an image-only `CarriageArtworkViewer` in the existing DOM overlay layer. The viewer:

- displays the selected local original-color image with `object-fit: contain`;
- uses a darkened backdrop and a maximum viewport footprint suitable for desktop and mobile;
- contains no visible title, description, pagination, project link, or metadata;
- closes through its explicit close button, backdrop click, or `Escape`;
- moves focus to the close control, traps focus while open, and restores the previous focus on close;
- supplies the image's accessible name to assistive technology without rendering extra visible copy.

The viewer reuses the existing `SceneContext` overlay state with a dedicated `carriage-artwork` layout. It does not introduce a second global modal store. The global overlay delegates that layout to a small isolated viewer component; existing Studio overlay layouts are unchanged.

While a carriage artwork overlay is open, train wheel, touch-drag, and navigation-key input are ignored. Route progress and camera transforms are not reset or recomputed. Closing the overlay restores the previous train input state.

Full images are loaded locally when the viewer opens. If the original fails, the viewer displays the available monochrome thumbnail at a safe scale. If both assets are unavailable, the overlay closes and the rest of the carriage continues operating.

## 6. Zodiac Passenger Model

### 6.1 Character families

The zodiac defines twelve reusable character families, not twelve named individuals. Rat, Ox, Tiger, Rabbit, Dragon, Snake, Horse, Goat, Monkey, Rooster, Dog, and Pig can each appear repeatedly with different:

- age group;
- gender expression;
- body height and build;
- face shape, expression, and distinguishing marks;
- clothing family and accessories;
- posture, action, personality, and carried object.

Each zodiac uses three complete illustrated character variants in a shared transparent atlas: two seated age/clothing/action variants and one standing travel variant. Seated illustrations contain no baked-in chair, armrest, backrest, or cushion. The atlas stores restrained original color, but the carriage material displays it in monochrome until that individual passenger is hovered.

Each passenger renders as one flat, double-sided paper-cutout plane. All source figures face the same three-quarter side direction; side-dependent mirroring and a restrained inward rotation make opposing bench rows face each other while remaining readable from the aisle. This adds no billboards, second controller, or permanent per-character frame work.

### 6.2 Passenger density and distribution

FULL mode places eight to twelve passengers in each active carriage. LOW mode keeps four to six primary passengers.

Generation uses a seeded deterministic selector based on the carriage index. The same carriage does not reshuffle after remounting. Repeated zodiac species are allowed, but adjacent seats may not use the same species, age group, clothing family, and pose combination.

The selector does not force exactly one appearance of every zodiac in a carriage or route cycle. Instead, weighting provides broad coverage while supporting multiple distinct people from the same zodiac family.

### 6.3 Actions and scenes

The first release supports static comic tableaux based on:

- reading a book or newspaper;
- sleeping or resting against the wall;
- looking through the window;
- two-person conversation;
- holding or arranging luggage;
- using a notebook or handheld device;
- caring for a child or travelling companion;
- waiting with work or travel equipment.

Most passengers remain static. At most two FULL-mode passengers per carriage receive low-amplitude breathing, leg swinging, or train-sway motion. LOW mode disables passenger animation.

Characters do not speak, accept clicks, change seats, or create route actions. Their only pointer response is the gradual monochrome-to-color reveal for the hovered cutout.

### 6.4 Medium theme association

Known destination carriages calculate the theme-linked count as `clamp(round(passengerCount * 0.3), 2, 4)` in FULL mode and `clamp(round(passengerCount * 0.3), 1, 2)` in LOW mode. All remaining characters are ordinary travellers. Theme-linked characters use an associated outfit, prop, or activity:

- **Gallery:** sketchbooks, cameras, print envelopes, or visual-review poses;
- **Studio:** work jackets, notebooks, tool bags, or engineering diagrams;
- **About:** travel clothing, journals, tickets, and tagged luggage;
- **Contact:** mail satchels, radio equipment, dispatch notes, or signal-related props.

Theme characters remain passengers rather than staff uniforms or staged exhibition actors. Unknown destinations use only the ordinary-traveller pool.

## 7. Placement and Clearance

Passenger positions are defined in carriage-local coordinates and validated before rendering.

- Seated characters use anchors derived from the existing seat bays rather than a second seat layout.
- Body bounds must remain inside their seat envelope and outside `|x| < 1.65` below the approved aisle height.
- Feet, luggage, and props may not enter the central aisle.
- No character or prop may enter the side-door path, the final connection zones, window openings, route boards, or carriage-number displays.
- Conversation pairs occupy adjacent validated seats and never face across the aisle with limbs extending into it.
- At most two optional standing passengers may use validated wall-side service areas. If no valid standing anchor exists, the selector replaces them with seated poses.
- Child-scale characters appear only in an approved paired seating scene with an adult-scale companion.
- Camera-facing head and upper-body bounds remain outside the central camera envelope.

Art and passenger validation extends the existing shared carriage clearance utilities. Failed optional content is skipped; essential counts are fulfilled only from prevalidated fallback anchors.

## 8. Components and Data Flow

### `carriageArtworkConfig`

Owns the artwork manifest, destination poster mapping, placement candidates, deterministic selection, FULL/LOW density, aspect ratios, accessible names, and rights metadata.

### `CarriageWallArtLayer`

Receives the current carriage config, artwork resources, `lowDetail`, and the existing overlay-opening callback. It renders validated frames and monochrome image planes without owning route or camera state.

### `WallArtworkFrame`

Renders one validated frame and its image. It owns artwork hover/click presentation and remains the only new clickable WebGL component.

### `CarriageArtworkViewer`

Renders the image-only DOM dialog for `carriage-artwork` overlay content and owns focus, keyboard close, image-load fallback, and backdrop behavior.

### `carriagePassengerConfig`

Owns the seeded character generator, archetype pools, theme weights, scene pairings, placement anchors, LOW filtering, and deterministic animation selection.

### `CarriagePassengerLayer`

Renders one static paper-cutout atlas batch plus the small animated subset. Clothing, actions, props, and zodiac heads are complete illustrations inside the shared atlas. Passenger batches enable raycasts only for per-instance hover color targets; they expose no click handler and do not stop route or door events.

### Shared resources and motion

Passenger image atlases, plane geometry, materials, and reusable props are created at the corridor-manager lifecycle level and disposed with the existing furnishing resources.

The current furnishing strap animation and the two optional passenger roots share one carriage-level frame callback. The callback updates preallocated refs and scalar values only. No passenger owns a separate `useFrame`, and the callback creates no vectors, matrices, arrays, or objects per frame.

The final data flow is:

`carriage config + segment index + lowDetail` → deterministic artwork/passenger configs → clearance filtering → batched WebGL layers → selected artwork passed through existing overlay state → image-only DOM viewer.

## 9. Rendering and Asset Budgets

Static paper-cutout passengers use one atlas-backed batch. The optional animated passenger uses one additional atlas-backed batch so the complete illustrated figure moves as a single low-cost root.

Wall frames are instanced. Monochrome thumbnails share an atlas-backed material; full-color originals exist only in the DOM viewer and do not consume WebGL draw calls.

Budgets per active carriage are:

- **FULL:** eight to twelve passengers, three to five artworks, no more than ten new draw calls for this feature, and no more than twenty-two furnishing draw calls including the existing layer;
- **LOW:** four to six static passengers, two to three artworks, no more than five new draw calls for this feature, and no more than eleven furnishing draw calls including the existing layer;
- at most two animated passenger roots in FULL and none in LOW;
- one shared furnishing frame callback per carriage;
- no new real-time lights, shadows, post-processing, GLB models, or runtime asset requests.

Each original artwork targets a longest edge of approximately 1600 pixels and a compressed local file size of at most 350 KB where the source permits. Monochrome carriage thumbnails are packed into atlases no larger than 2048 by 2048 pixels. LOW devices do not preload full-color originals.

## 10. Accessibility and Input Safety

- Artwork frames expose descriptive accessible names through the train-route screen-reader overlay.
- The DOM viewer uses `role="dialog"`, `aria-modal="true"`, an accessible close label, focus trapping, and focus restoration.
- The selected image has meaningful alternative text even though no visible caption is shown.
- Passenger content is decorative and creates no redundant screen-reader controls.
- Passenger meshes cannot receive pointer events or intercept doors.
- Artwork frame targets stay on wall sections that do not overlap a door's pointer area.
- Opening the viewer blocks train movement input without modifying camera ownership, route progress, or room state.

## 11. Failure and Fallback Behaviour

- Unknown destinations receive generic passengers and cultural artwork only.
- Invalid art rights metadata fails development tests and excludes the item from production selection.
- A missing optional artwork or invalid placement is omitted.
- A missing original-color image falls back to its monochrome thumbnail in the viewer.
- A missing character variant falls back to the base zodiac head, ordinary outfit, and seated-rest pose.
- If a standing or paired-scene placement fails clearance, the generator uses a validated seated fallback.
- LOW mode always remains available and removes passenger animation, secondary props, and surplus artwork.
- Disabling the train-route feature continues to restore the legacy corridor without mounting these layers.

## 12. Verification Strategy

Automated tests must verify:

- each destination receives exactly one matching theme poster;
- FULL and LOW artwork counts stay within their ranges;
- route carriages without a destination receive cultural artwork but no invented theme poster;
- artwork selection is deterministic and adjacent segments avoid the same sequence;
- every selectable artwork has local assets, aspect data, an accessible name, source metadata, and approved rights status;
- all artwork and passenger placements pass aisle, seat, side-door, connection, window, display, and camera-envelope checks;
- FULL passenger counts remain between eight and twelve and LOW counts between four and six;
- repeated zodiac families can produce distinct age, clothing, expression, and pose combinations;
- exact adjacent character duplicates are rejected;
- known destinations use the exact FULL/LOW theme-linked count formulas while unknown destinations remain generic;
- passenger descendants expose hover-only raycasts, per-instance color mixing, and no click handlers;
- artwork frames remain the only new clickable raycasts;
- opening a frame sends only the selected image to the `carriage-artwork` overlay layout;
- close button, backdrop, `Escape`, focus restoration, original-image fallback, and train-input restoration work;
- static resources are shared and disposed at the corridor-manager lifecycle;
- one frame callback updates straps and the limited animated subset without per-frame allocation;
- FULL and LOW draw-call and instance estimates remain within explicit budgets;
- the existing automated suite, focused lint, and production build remain green.

Browser acceptance covers Gallery, Studio, About, and Contact on desktop and mobile in FULL and LOW modes. It records:

1. carriage entrance and centre-seat density;
2. side-door approach and actual side-door click;
3. closed and open connection paths;
4. theme poster, public-domain painting, and calligraphy thumbnails;
5. actual opening of each artwork family;
6. monochrome thumbnail to original-color viewer transition;
7. close button, backdrop, and `Escape` restoration;
8. passenger variety, paired scenes, theme-linked characters, and the animated subset;
9. unobstructed aisle, windows, displays, and camera envelope;
10. clean browser warning and error logs.

## 13. Non-Goals

The first release does not include passenger dialogue, click reactions, seat changes, procedural walking, facial lip sync, character selection, artwork captions, image galleries within the viewer, artwork links, new achievements, new audio, or new room content.

It also does not change the train route, scroll feel, camera path, side-door behavior, connection-door behavior, room logic, floor, windows, exterior environment, or existing furnishing theme bays.

## 14. Implementation Sequence

1. Add artwork metadata, local asset processing, deterministic selection, and rights/placement tests.
2. Add passenger archetypes, seeded generation, seat anchors, clearance rules, and FULL/LOW budget tests.
3. Build shared artwork and passenger resources with lifecycle tests.
4. Render batched passenger scenes with hover-only color reveal and integrate the shared motion callback.
5. Render interactive wall frames and connect the dedicated artwork overlay layout.
6. Add the image-only viewer, focus/input locking, and failure fallback tests.
7. Integrate both layers into the existing carriage furnishing composition.
8. Run focused tests after each task, then complete lint, full tests, production build, and browser acceptance before completion.

This sequence preserves the current train behavior while proving metadata, clearance, determinism, performance, interaction, and visual quality independently.
