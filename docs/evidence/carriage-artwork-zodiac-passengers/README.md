# Carriage Artwork and Zodiac Passenger Acceptance Evidence

Verified against the approved design and the approved paper-cutout passenger amendment on 2026-08-05.

## Captures

- `desktop-gallery-passengers.png` — current FULL Gallery black-and-white paper-cutout passenger density and variety.
- `desktop-gallery-theme-thumbnail.png` — monochrome Gallery theme poster in the carriage.
- `desktop-gallery-theme-viewer.png` — original-color Gallery theme poster viewer.
- `desktop-gallery-painting-viewer.png` — original-color public-domain painting viewer.
- `desktop-gallery-calligraphy-viewer.png` — original ink-and-paper calligraphy viewer.
- `desktop-gallery-side-door.png` — passenger and artwork clearance at the working side door.
- `desktop-gallery-connection-open.png` — unobstructed opened connection path.
- `desktop-studio-passengers.png` — pre-amendment Studio placement capture retained as a route baseline.
- `desktop-about-passengers.png` — pre-amendment About placement capture retained as a route baseline.
- `desktop-contact-passengers.png` — pre-amendment Contact placement capture retained as a route baseline.
- `mobile-gallery-passengers.png` — current 390 × 844 paper-cutout passenger composition.
- `mobile-gallery-artwork-viewer.png` — 390 × 844 contained artwork viewer.
- `low-gallery-passengers.png` — detected-LOW static five-passenger fallback.
- `low-gallery-artwork.png` — detected-LOW two-artwork fallback with the Gallery poster retained.
- `desktop-passenger-seating-default.png` — current default-monochrome passengers seated directly on the existing facing train benches.
- `desktop-passenger-hover-transition.png` — partial color reveal 180 ms after hovering one passenger.
- `desktop-passenger-hover-color.png` — the same passenger at full original color while the remaining carriage stays monochrome.
- `desktop-passenger-hover-reset.png` — monochrome state restored after the pointer leaves.
- `mobile-passenger-facing-seats.png` — 390 × 844 facing-seat composition after entering Gallery.

All captures are valid PNG files. The new desktop seating and hover captures are 1440 × 900; earlier desktop and LOW captures are 1280 × 720; mobile captures are 390 × 844.

## Automated Acceptance Results

- Focused passenger follow-up tests: PASS — 13 tests, 0 failures.
- Complete test suite: PASS — 223 tests, 0 failures.
- Focused ESLint: PASS — exit 0.
- Complete repository ESLint: NOT CLEAN — 245 pre-existing errors/warnings in unrelated legacy files; none are in the focused changed-file lint set.
- Production build: PASS — Vite production build completed; only the existing large-chunk advisory was emitted.
- Diff whitespace check: PASS — `git diff --check` produced no output.
- Deterministic remount behavior: PASS.
- FULL and LOW passenger density, animation limits, and draw-call budgets: PASS.
- Medium destination-theme association: PASS.
- FULL and LOW artwork density and exactly one matching destination poster: PASS.
- Passenger interaction ownership: PASS — hover-only per-instance raycasts, no passenger click action, and artwork-only click ownership.
- Paper-cutout resource contract: PASS — 12 zodiac families × 3 variants in one 1536 × 1536 transparent original-color atlas, displayed through a monochrome-first shader.
- Paper-cutout batching: PASS — one static atlas batch, one optional animated atlas batch, and no passenger body primitives.
- Seat, aisle, standing-anchor, door, display, and furnishing clearance constraints: PASS.
- Image-only dialog, focus restoration implementation, screen-reader artwork registry, three close paths, and train-input gate: PASS.

## Browser Acceptance Results

- FULL Gallery paper-cutout density and visible zodiac, age, clothing, and pose variation: PASS.
- Paper-cutout carriage treatment: PASS — transparent silhouettes, monochrome rendering, readable near/far depth, and an unobstructed central aisle.
- Existing-seat integration: PASS — passenger art contains no chair, armrest, backrest, or cushion; seated figures rest directly on the train benches.
- Facing-seat orientation: PASS — left and right rows mirror the common source profile and face inward toward each other.
- Passenger color hover: PASS — the target passenger transitions from monochrome through partial color to original color, then fades back after pointer exit; passengers have no click action.
- Current paper-cutout visual recapture: PASS for Gallery desktop and mobile.
- Current Studio, About, and Contact paper-cutout recaptures: NOT COMPLETED — they share the verified rendering layer and their deterministic configurations pass automated checks, but the retained destination screenshots predate the paper-cutout amendment.
- Monochrome in-carriage thumbnails and original-color/ink-and-paper enlargement: PASS.
- Image-only viewer with no title, description, pagination, or project link: PASS.
- Close button, backdrop, and Escape: PASS.
- Gallery side door enters the existing Gallery room: PASS.
- Inter-carriage connection opens and leaves the route clear: PASS.
- Viewer closes back onto the same visible route position: PASS.
- LOW device acceptance: PASS — Android user agent plus four-core emulation made the existing detector report `LOW`; five passengers and two artworks were visible, with no query-string quality override.
- Runtime artwork requests remain local: PASS — CDP recorded the artwork atlas at `http://127.0.0.1:4173/textures/train/artwork/carriage-artwork-atlas.webp` and no artwork request to a remote host; viewer originals use the verified local `/textures/train/artwork/original/` paths.
- Application browser errors: 0. Six recorded warnings came from an unrelated installed Chrome extension content script rather than `localhost`.
- Mobile layout and touch close: PASS — the 390 × 844 viewer contains the full image without cropping and closes through its visible close control.
- Mobile paper-cutout composition: PASS — the 390 × 844 view retains the LOW passenger silhouettes without blocking the route view.
- Mobile in-carriage tap-to-open: NOT COMPLETED — the narrow Gallery view did not expose a wall image at a reliable tap coordinate in this browser session; the viewer was opened at desktop width before switching to 390 × 844.
- Attempted route scrolling while the viewer remained open: NOT COMPLETED — the unchanged route position after close and the automated input-gate assertion were verified, but an explicit browser scroll attempt while open was not recorded.
- Screen-reader control activation and focus restoration in browser: NOT COMPLETED — implementation and focused source gates passed, but the hidden screen-reader button could not be reliably activated through the browser harness.
- Subtle FULL passenger animation by visual motion capture: NOT COMPLETED — configuration and render gates prove the one-animation maximum and zero LOW animations, but still screenshots do not prove motion amplitude.

The incomplete items above are reported rather than promoted to visual PASS. They do not indicate an automated regression; they identify browser evidence that was not directly captured in this run.
