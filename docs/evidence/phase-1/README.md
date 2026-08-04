# Phase 1 browser evidence

Date: 2026-08-03

Environment:

- macOS, Chromium via Playwright CLI
- Desktop viewport: 1280 × 720
- Mobile viewport: 390 × 844, `isMobile: true`, `hasTouch: true`
- Default server: `VITE_ENABLE_TRAIN_PILOT=true`
- Rollback server: `VITE_ENABLE_TRAIN_PILOT=false`

Verified flows:

1. Entered the pilot carriage through the original entrance.
2. Traversed segment windows in the order 0 → 1 → 2 → 1 → 0 and returned to the carriage.
3. Entered Studio, exited with Escape, and entered Studio a second time.
4. Dispatched a trusted vertical touch gesture in a mobile context; the camera advanced from the carriage entrance to the Studio door.
5. Started a second server with the pilot flag disabled and confirmed that segment 0 rendered the original corridor.

Evidence:

- `carriage-entry-fixed.png`: pilot carriage after the door-gap alignment fix.
- `segment-two.png`: legacy segment reached after forward traversal.
- `carriage-return-after-segments.png`: pilot carriage after returning across segment boundaries.
- `studio-room.png`: Studio room after entry.
- `mobile-carriage-before-swipe.png`: touch-capable mobile context before the vertical gesture.
- `mobile-carriage-after-swipe.png`: same context after the gesture, near the Studio door.
- `rollback-original-corridor.png`: original segment 0 with the pilot flag disabled.

Performance sampling:

- Five-second stable `requestAnimationFrame` sample: pilot 119.998 FPS, rollback 119.798 FPS.
- Production preview ready-time pair: pilot 12.666 s, rollback 12.971 s.
- Development-mode three-sample medians were noisy (pilot 11.199 s, rollback 10.013 s), so they are not used as release evidence.

Interpretation: the sampled production path and stable frame loop show no regression, but a larger repeatable production sample is still required before treating the PRD's performance threshold as a release gate rather than Phase 1 engineering evidence.

Known baseline console noise:

- PostHog is initialized without a local token.
- Sanity rejects the local development origin through CORS.
- No new persistent error signature was observed during the tested flows.
