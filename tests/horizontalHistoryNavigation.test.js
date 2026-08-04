import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const baseStyles = await readFile(path.join(projectRoot, 'src/styles/_base.scss'), 'utf8');
const appSource = await readFile(path.join(projectRoot, 'src/App.jsx'), 'utf8');
const overlaySource = await readFile(
    path.join(projectRoot, 'src/components/dom/StationEntryOverlay.jsx'),
    'utf8'
);
const infiniteCameraSource = await readFile(
    path.join(projectRoot, 'src/hooks/useInfiniteCamera.js'),
    'utf8'
);

let wheelGestures = {};
try {
    wheelGestures = await import('../src/utils/wheelGestures.js');
} catch {
    // RED phase: the shared horizontal-gesture guard does not exist yet.
}

test('distinguishes horizontal history gestures from vertical scene progress', () => {
    assert.equal(wheelGestures.isHorizontalWheelGesture?.({ deltaX: 40, deltaY: 4 }), true);
    assert.equal(wheelGestures.isHorizontalWheelGesture?.({ deltaX: 4, deltaY: 40 }), false);
    assert.equal(wheelGestures.isHorizontalWheelGesture?.({ deltaX: 0, deltaY: -20 }), false);
});

test('prevents only a cancelable dominant-horizontal wheel gesture', () => {
    let preventCount = 0;
    const horizontalEvent = {
        deltaX: -30,
        deltaY: 2,
        cancelable: true,
        preventDefault: () => { preventCount += 1; }
    };
    const verticalEvent = {
        deltaX: 2,
        deltaY: 30,
        cancelable: true,
        preventDefault: () => { preventCount += 1; }
    };

    assert.equal(
        wheelGestures.preventHorizontalHistoryNavigation?.(horizontalEvent),
        true
    );
    assert.equal(wheelGestures.preventHorizontalHistoryNavigation?.(verticalEvent), false);
    assert.equal(preventCount, 1);
});

test('applies CSS containment without disabling vertical touch scrolling', () => {
    assert.match(baseStyles, /overscroll-behavior-x:\s*none/);
    assert.match(baseStyles, /overflow-x:\s*hidden/);
    assert.match(baseStyles, /touch-action:\s*pan-y pinch-zoom/);
});

test('installs one non-passive capture guard and ignores horizontal progress input', () => {
    assert.match(appSource, /useHorizontalHistoryNavigationGuard/);
    assert.match(overlaySource, /isHorizontalWheelGesture\(event\)/);
    assert.match(infiniteCameraSource, /isHorizontalWheelGesture\(e\)/);
});
