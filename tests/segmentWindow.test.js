import test from 'node:test';
import assert from 'node:assert/strict';

let segmentWindow = {};

try {
    segmentWindow = await import('../src/utils/segmentWindow.js');
} catch {
    // The first TDD run intentionally happens before the module exists.
}

test('maps corridor boundary positions to the same segment indices', () => {
    assert.equal(segmentWindow.getSegmentFromZ?.(10, 80), 0);
    assert.equal(segmentWindow.getSegmentFromZ?.(-69.99, 80), 0);
    assert.equal(segmentWindow.getSegmentFromZ?.(-70, 80), 1);
    assert.equal(segmentWindow.getSegmentFromZ?.(-150, 80), 2);
});

test('returns only previous, current and next segments', () => {
    assert.deepEqual(segmentWindow.getActiveSegmentIndices?.(0), [-1, 0, 1]);
    assert.deepEqual(segmentWindow.getActiveSegmentIndices?.(2), [1, 2, 3]);
});
