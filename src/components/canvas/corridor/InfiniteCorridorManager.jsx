import { useEffect, useMemo, useState, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';

import CorridorSegment, { SEGMENT_LENGTH } from './CorridorSegment';
import {
    getActiveSegmentIndices,
    getSegmentFromZ
} from '../../../utils/segmentWindow';
import {
    createLineArtFloorMaterials,
    disposeLineArtMaterials
} from '../entrance/lineArtMaterials';
import {
    createCarriageFurnishingResources,
    disposeCarriageFurnishingResources
} from '../train/carriageFurnishingResources.js';
import { TRAIN_ROUTE_ENABLED } from '../../../config/trainConfig';

/**
 * Wrapper to toggle segment visibility based on camera position.
 * Massively reduces Draw Calls by hiding segments fully behind the camera.
 */
const SegmentVisibilityWrapper = ({ children, segmentIndex }) => {
    const groupRef = useRef();
    const { camera } = useThree();

    // Z bounds for this segment
    // Segment bounds follow the active route length (short train or legacy corridor).
    const startZ = 10 - (segmentIndex * SEGMENT_LENGTH);
    const endZ = startZ - SEGMENT_LENGTH;

    useFrame(() => {
        if (!groupRef.current) return;
        // Camera looks towards -Z. 
        // If camera is significantly "in front" of the segment (e.g., camera Z is much less than endZ), hide it.
        // We reduce the buffer from 20 to 5. Once we pass the segment by 5 units, it disappears, freeing CPU.
        const isBehindCamera = camera.position.z < endZ - 5;
        // If camera is significantly "behind" the segment (e.g., camera Z is much greater than startZ + buffer), hide it.
        const isFarAhead = camera.position.z > startZ + 30;

        const isVisible = !(isBehindCamera || isFarAhead);

        if (groupRef.current.visible !== isVisible) {
            groupRef.current.visible = isVisible;
        }
    });

    return (
        <group ref={groupRef}>
            {children}
        </group>
    );
};

/**
 * InfiniteCorridorManager Component
 * 
 * Manages dynamic generation/removal of corridor segments.
 * 
 * hideDoorsForSegments: Array of segment indices that should hide their SegmentDoors
 * (used during entrance to avoid duplicate doors while keeping content preloaded)
 */
const InfiniteCorridorManager = ({
    onDoorEnter,
    hideDoorsForSegments = [], // Segments that should hide their SegmentDoors
    clipSegmentNeg1 = false, // Whether to clip segment -1 at EntranceDoors
    setCameraOverride, // Function to take over camera control
    journey,
    onJourneyIntent,
    onDestinationDoorRequest,
    onConnectionDoorOpen,
    lowDetail = false
}) => {
    const { camera } = useThree();
    const floorMaterials = useMemo(() => (
        TRAIN_ROUTE_ENABLED ? createLineArtFloorMaterials() : null
    ), []);
    const furnishingResources = useMemo(() => (
        TRAIN_ROUTE_ENABLED ? createCarriageFurnishingResources() : null
    ), []);
    // Pre-mount segments 0 and 1 so shaders compile during preloader.
    // Segment -1 is NOT pre-mounted to avoid visual collision with entrance doors.
    // It mounts dynamically when camera reaches entrance (behind camera = invisible stutter).
    const [activeSegments, setActiveSegments] = useState([0, 1]);
    const activeSegmentIndexRef = useRef(0);

    useEffect(() => () => {
        if (floorMaterials) disposeLineArtMaterials(floorMaterials);
    }, [floorMaterials]);

    useEffect(() => () => {
        if (furnishingResources) {
            disposeCarriageFurnishingResources(furnishingResources);
        }
    }, [furnishingResources]);

    // Update active segments based on camera position
    useFrame(() => {
        const currentSegment = getSegmentFromZ(camera.position.z, SEGMENT_LENGTH);
        if (currentSegment === activeSegmentIndexRef.current) return;

        activeSegmentIndexRef.current = currentSegment;

        // Render previous, current, and next segment
        const shouldBeActive = getActiveSegmentIndices(currentSegment);
        setActiveSegments(shouldBeActive);
    });

    return (
        <group>
            {activeSegments.map((segmentIndex) => (
                <SegmentVisibilityWrapper key={`seg-wrap-${segmentIndex}`} segmentIndex={segmentIndex}>
                    <CorridorSegment
                        key={`segment-${segmentIndex}`}
                        segmentIndex={segmentIndex}
                        onDoorEnter={onDoorEnter}
                        hideSegmentDoors={hideDoorsForSegments.includes(segmentIndex)}
                        zClip={clipSegmentNeg1 && segmentIndex === -1 ? 22 : 100000}
                        setCameraOverride={setCameraOverride}
                        journey={journey}
                        onJourneyIntent={onJourneyIntent}
                        onDestinationDoorRequest={onDestinationDoorRequest}
                        onConnectionDoorOpen={onConnectionDoorOpen}
                        floorMaterials={floorMaterials}
                        furnishingResources={furnishingResources}
                        lowDetail={lowDetail}
                    />
                </SegmentVisibilityWrapper>
            ))}
        </group>
    );
};

export default InfiniteCorridorManager;
