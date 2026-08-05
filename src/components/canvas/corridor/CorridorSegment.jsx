import { useMemo, memo } from 'react';
import { Text } from '@react-three/drei';

import CorridorWalls from './CorridorWalls';
import DoorSection from './DoorSection';
import SegmentDoors from './SegmentDoors';
import Avatar from './Avatar';
import HeroText from './HeroText';
import Doodles from './Doodles';
import CorridorDecorations from './CorridorDecorations';
import TrainCarriage from '../train/TrainCarriage';
import {
    TRAIN_DOOR_CENTER_OFFSET,
    TRAIN_ROUTE_ENABLED,
    TRAIN_SEGMENT_LENGTH,
    getTrainCarriageConfig,
    getTrainSegmentZOffset
} from '../../../config/trainConfig';

/**
 * CorridorSegment Component
 * 
 * A single repeatable chunk of the infinite corridor.
 * Each segment contains walls, portfolio text, doors, and decorations.
 * 
 * Segment length comes from trainConfig so carriage rhythm stays consistent.
 * Positioned based on segmentIndex * segmentLength
 */
const SEGMENT_LENGTH = TRAIN_SEGMENT_LENGTH;

// Sawtooth Geometry Constants (Shared with CorridorWalls logic conceptually)
const WALL_X_OUTER = 3.5;
const WALL_X_INNER = 1.7;
const DOOR_Z_SPAN = 4;
// Angle of the wall relative to the corridor axis
const WALL_ANGLE = Math.atan2(WALL_X_OUTER - WALL_X_INNER, DOOR_Z_SPAN);


const CorridorSegment = ({
    segmentIndex = 0,
    onDoorEnter,
    hideSegmentDoors = false, // Hide only SegmentDoors while keeping content preloaded
    zClip = 100000, // Clipping plane (render everything with Z < zClip)
    setCameraOverride, // Function to take over camera control
    journey,
    onJourneyIntent,
    onDestinationDoorRequest,
    onConnectionDoorOpen,
    floorMaterials,
    furnishingResources,
    lowDetail = false
}) => {

    // Calculate Z offset based on segment index
    // Segment 0 starts at Z=10, goes to Z=-70
    const zOffset = getTrainSegmentZOffset(segmentIndex);
    const carriageConfig = getTrainCarriageConfig(segmentIndex);

    // Door positions within this segment (relative to segment start)
    const doors = useMemo(() => {
        const legacyDoorDefs = [
            {
                id: `gallery-${segmentIndex}`,
                roomId: 'gallery',
                relativeZ: -18,
                side: 'left',
                label: 'THE GALLERY',
                icon: '◈',
                color: '#f5efe6'
            },
            {
                id: `studio-${segmentIndex}`,
                roomId: 'studio',
                relativeZ: -32,
                side: 'right',
                label: 'THE STUDIO',
                icon: '▶',
                color: '#e6f5ef'
            },
            {
                id: `about-${segmentIndex}`,
                roomId: 'about',
                relativeZ: -48,
                side: 'left',
                label: 'THE ABOUT',
                icon: '★',
                color: '#efe6f5',
                enterDistance: 25 // Enter deep into the room (clouds are far back)
            },
            {
                id: `connect-${segmentIndex}`,
                roomId: 'contact',
                relativeZ: -62,
                side: 'right',
                label: "LET'S CONNECT",
                icon: '✉',
                color: '#f5e6e6'
            },
        ];

        const doorDefs = carriageConfig?.doors ?? legacyDoorDefs;

        return doorDefs.map(def => {
            // Calculate adjusted Position and Rotation for Sawtooth Walls
            const xBase = (WALL_X_OUTER + WALL_X_INNER) / 2; // Midpoint of the angled wall
            const xPos = def.side === 'left' ? -xBase : xBase;

            // Rotation:
            // Left Wall: Normal was (1,0,0) [RotY 90]. Now angle it towards camera (+Z).
            // Rotate Clockwise by WALL_ANGLE.
            // Right Wall: Normal was (-1,0,0) [RotY -90]. Angle towards camera (+Z).
            // Rotate Counter-Clockwise by WALL_ANGLE.

            const baseRot = def.side === 'left' ? Math.PI / 2 : -Math.PI / 2;
            const rotOffset = def.side === 'left' ? -WALL_ANGLE : WALL_ANGLE;

            return {
                ...def,
                id: `${def.id}-${segmentIndex}`,
                x: xPos,
                rotation: baseRot + rotOffset
            };
        });
    }, [carriageConfig, segmentIndex]);

    if (TRAIN_ROUTE_ENABLED && segmentIndex < 0) return null;

    return (
        <group position={[0, 0, 0]}>
            {carriageConfig ? (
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
            ) : (
                <>
                    {/* Legacy corridor visuals stay available for non-pilot segments and rollback. */}
                    <CorridorWalls
                        zStart={zOffset}
                        length={SEGMENT_LENGTH}
                        doorPositions={doors}
                        zClip={zClip}
                    />

                    <group position={[0, 0, zOffset - 2]}>
                        <HeroText position={[0, -0.1, -0.5]} />
                        <Avatar position={[0, -0.61, -0.3]} />
                        <Doodles />
                        <Text
                            position={[1.7, 1.4, 0.3]}
                            fontSize={0.12}
                            color="#ccc"
                            anchorX="center"
                        >
                            #{segmentIndex}
                        </Text>
                    </group>

                    <CorridorDecorations
                        segmentLength={SEGMENT_LENGTH}
                        zOffset={zOffset}
                        corridorWidth={WALL_X_OUTER * 2}
                        corridorHeight={3.5}
                        zClip={zClip}
                        setCameraOverride={setCameraOverride}
                    />
                    {/* Legacy project rooms remain available only when the train flag is disabled. */}
                    {!hideSegmentDoors && doors.map((door) => (
                        <DoorSection
                            key={door.id}
                            position={[
                                door.x,
                                0,
                                zOffset + door.relativeZ + TRAIN_DOOR_CENTER_OFFSET
                            ]}
                            side={door.side}
                            label={door.label}
                            roomId={door.roomId}
                            icon={door.icon}
                            color={door.color}
                            enterDistance={door.enterDistance}
                            onEnter={() => onDoorEnter?.(door.roomId)}
                            setCameraOverride={setCameraOverride}
                            segmentIndex={segmentIndex}
                        />
                    ))}

                    {!hideSegmentDoors && (
                        <SegmentDoors
                            position={[0, 0, zOffset - SEGMENT_LENGTH + 5]}
                            corridorHeight={3.5}
                        />
                    )}
                </>
            )}
        </group>
    );
};

const MemoizedCorridorSegment = memo(CorridorSegment);

export { SEGMENT_LENGTH, WALL_X_OUTER, WALL_X_INNER, DOOR_Z_SPAN };
export default MemoizedCorridorSegment;
