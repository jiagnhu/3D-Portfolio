export const getSegmentFromZ = (z, segmentLength) => (
    Math.floor((10 - z) / segmentLength)
);

export const getActiveSegmentIndices = (currentSegment) => ([
    currentSegment - 1,
    currentSegment,
    currentSegment + 1
]);
