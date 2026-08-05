import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useThree } from '@react-three/fiber';

import InfiniteCorridorManager from './corridor/InfiniteCorridorManager';
import EntranceDoors from './entrance/EntranceDoors';
import EmptyCorridor from './entrance/EmptyCorridor';
import TeleportRoom from './corridor/TeleportRoom';
import RoomWarmup from './corridor/RoomWarmup';
import useInfiniteCamera from '../../hooks/useInfiniteCamera';
import SignSystem from './entrance/SignSystem';
import StationEntry from './entrance/StationEntry';
import TrainJourneyController from './train/TrainJourneyController';
import { useScene } from '../../context/SceneContext';
import { useAudio } from '../../context/AudioManager';
import {
    STATION_ENTRY_ENABLED,
    STATION_ENTRY_PHASES
} from '../../config/stationEntryConfig';
import {
    TRAIN_ROUTE_ENABLED,
    TRAIN_SEGMENT_LENGTH
} from '../../config/trainConfig';
import {
    TRAIN_JOURNEY_PHASES,
    getTrainMovementFactor
} from '../../utils/trainJourneyState';
import {
    constrainTrainCameraZ,
    getConnectionDoorId
} from '../../utils/trainConnectionDoors';
import { getSceneMode, isTrainSceneMode } from '../../utils/sceneMode';
import { getJourneySceneAudioMode } from '../../utils/sceneAudio';
import { pauseBackgroundMusic } from '../../utils/audioManager';

// Positioning:
// - Segment -1's SegmentDoors are at Z=15
// - Entrance doors at Z=22 (in front of segment doors)
// - Portfolio title at Z≈5.5
// - Camera starts at Z=28, ends at Z=8 (in front of avatar)
const ENTRANCE_DOORS_Z = 22;

/**
 * Experience Component
 * 
 * Flow:
 * 1. Preloader fades out -> user sees 3D entrance doors
 * 2. Click doors -> they open + camera flies through
 * 3. Behind doors: infinite portfolio route
 */
const Experience = ({
    onSceneReady,
    performanceTier,
    stationEntryPhase = STATION_ENTRY_PHASES.COMPLETE,
    stationEntryProgressRef,
    onStationCameraComplete,
    onStationPhaseChange
}) => {
    // Use SceneContext for room state
    const {
        hasEntered,
        markEntered,
        enterRoom,
        exitRoom,
        isTeleporting,
        currentRoom,
        overlayContent
    } = useScene();

    const isCarriageArtworkOpen = overlayContent?.layout === 'carriage-artwork';
    const sceneMode = getSceneMode(currentRoom);
    const { setSceneAudioMode } = useAudio();
    const { camera } = useThree();
    const [journeyPhase, setJourneyPhase] = useState(TRAIN_JOURNEY_PHASES.RIDING);
    const [activeDestinationId, setActiveDestinationId] = useState(null);
    const [openConnectionIds, setOpenConnectionIds] = useState([]);
    const [routeWarmupComplete, setRouteWarmupComplete] = useState(false);
    const [routeHandoffActive, setRouteHandoffActive] = useState(false);
    const journeyIntentRef = useRef(null);
    const destinationRequestRef = useRef(null);
    const sceneAudioMode = getJourneySceneAudioMode({
        hasEntered,
        sceneMode,
        journeyPhase
    });

    useEffect(() => {
        setSceneAudioMode(sceneAudioMode);
    }, [sceneAudioMode, setSceneAudioMode]);

    // The landing-page music predates the scene-aware audio system. Stop it
    // once the user boards so the train and each existing room own their sound.
    useEffect(() => {
        if (hasEntered) {
            pauseBackgroundMusic();
        }
    }, [hasEntered]);

    const handleNavigationIntent = useCallback(({ direction }) => {
        if (
            !hasEntered
            || !TRAIN_ROUTE_ENABLED
            || !isTrainSceneMode(sceneMode)
            || journeyPhase === TRAIN_JOURNEY_PHASES.RIDING
        ) {
            return false;
        }

        return journeyIntentRef.current?.(direction) === true;
    }, [hasEntered, journeyPhase, sceneMode]);

    // Camera control - both scroll and parallax only work after entering
    // Disable during teleporting to prevent scroll interference
    const constrainCameraZ = useCallback(({ currentZ, proposedZ }) => (
        TRAIN_ROUTE_ENABLED
            ? constrainTrainCameraZ({ currentZ, proposedZ, openConnectionIds })
            : proposedZ
    ), [openConnectionIds]);

    const { setCameraOverride } = useInfiniteCamera({
        segmentLength: TRAIN_SEGMENT_LENGTH,
        scrollSpeed: 0.025,
        parallaxIntensity: 0.4,
        smoothing: 0.06,
        glanceIntensity: TRAIN_ROUTE_ENABLED ? 0 : 0.15,
        sceneMode,
        scrollEnabled: hasEntered
            && !isTeleporting
            && !isCarriageArtworkOpen
            && isTrainSceneMode(sceneMode)
            && journeyPhase === TRAIN_JOURNEY_PHASES.RIDING,
        parallaxEnabled: hasEntered
            && !isTeleporting
            && !isCarriageArtworkOpen
            && isTrainSceneMode(sceneMode)
            && journeyPhase === TRAIN_JOURNEY_PHASES.RIDING,
        onNavigationIntent: handleNavigationIntent,
        constrainCameraZ
    });

    const movementFactor = getTrainMovementFactor(journeyPhase);
    const journeyVisualState = useMemo(() => ({
        phase: journeyPhase,
        movementFactor,
        activeDestinationId,
        openConnectionIds
    }), [activeDestinationId, journeyPhase, movementFactor, openConnectionIds]);

    const handleConnectionDoorOpen = useCallback((segmentIndex) => {
        const doorId = getConnectionDoorId(segmentIndex);
        setOpenConnectionIds((current) => (
            current.includes(doorId) ? current : [...current, doorId]
        ));
    }, [setOpenConnectionIds]);

    const handleJourneyIntent = useCallback((direction) => (
        journeyIntentRef.current?.(direction) === true
    ), []);

    const handleDestinationDoorRequest = useCallback((destinationId) => (
        destinationRequestRef.current?.(destinationId) === true
    ), []);

    // NOTE: Camera override is now managed directly by DoorSection.jsx
    // We removed the useEffect that was calling setCameraOverride here because
    // it conflicted with DoorSection's direct control and caused camera jumps.
    // The scrollEnabled/parallaxEnabled props already handle disabling scroll when in room.


    // Handle entrance complete
    const handleEntranceComplete = useCallback(() => {
        markEntered();
    }, [markEntered]);

    const handleRouteWarmupComplete = useCallback(() => {
        setRouteWarmupComplete(true);
        onSceneReady?.();
    }, [onSceneReady, setRouteWarmupComplete]);

    // The approved station owns the camera only during the pre-entry sequence.
    // An opaque DOM curtain hides this coordinate reset before the existing
    // infinite-camera hook takes ownership at the original corridor start.
    useEffect(() => {
        if (
            !STATION_ENTRY_ENABLED ||
            hasEntered ||
            stationEntryPhase !== STATION_ENTRY_PHASES.HANDOFF
        ) return undefined;

        const routeRevealTimer = window.setTimeout(
            () => setRouteHandoffActive(true),
            320
        );
        const handoffTimer = window.setTimeout(() => {
            camera.position.set(0, 0.2, 8);
            camera.rotation.set(0, 0, 0);
            markEntered();
        }, 460);

        return () => {
            window.clearTimeout(routeRevealTimer);
            window.clearTimeout(handoffTimer);
        };
    }, [camera, hasEntered, markEntered, stationEntryPhase]);

    // Handle door enter from inside corridor
    const handleDoorEnter = useCallback((doorId) => {
        enterRoom(doorId);
        // console.log('Entering:', doorId);
    }, [enterRoom]);

    // Optimization: Low tier has simpler lighting
    const isLowTier = performanceTier === 'LOW';

    return (
        <>
            {/* === ROOM WARM-UP (pre-renders all rooms off-screen during preloader) === */}
            {/* RoomWarmup mounts all 4 rooms 500 units below, compiles shaders via gl.compile(), 
                then self-destructs and signals onSceneReady. This ensures both corridor segments
                AND room shaders are pre-compiled before the user starts interacting. */}
            <RoomWarmup
                onWarmupComplete={handleRouteWarmupComplete}
                isLowTier={isLowTier}
            />

            {/* === GLOBAL LIGHTING === */}
            {/* <ambientLight intensity={isLowTier ? 2.5 : 2.2} /> */}
            {/* <directionalLight
                position={[5, 10, 5]}
                intensity={0.8}
                color="#acacac"
                castShadow={!isLowTier}
                shadow-mapSize={[1024, 1024]}
            /> */}
            {/* <directionalLight position={[-5, 8, -10]} intensity={0.4} color="#ffffff" /> */}

            {STATION_ENTRY_ENABLED && (
                <group visible={!hasEntered}>
                    <StationEntry
                        phase={hasEntered ? STATION_ENTRY_PHASES.HANDOFF : stationEntryPhase}
                        progressRef={stationEntryProgressRef}
                        onCameraComplete={onStationCameraComplete}
                        onPhaseChange={onStationPhaseChange}
                    />
                </group>
            )}

            {/* The complete legacy entrance stays available for one-flag rollback. */}
            {!hasEntered && !STATION_ENTRY_ENABLED && (
                <>
                    <EmptyCorridor camera={camera} />
                    <EntranceDoors
                        position={[0, 0, ENTRANCE_DOORS_Z]}
                        onComplete={handleEntranceComplete}
                    />
                    <SignSystem position={[0, 0, ENTRANCE_DOORS_Z]} />
                </>
            )}

            {/* Render behind the preloader once so route shaders and buffers reach the GPU. */}
            <group
                visible={
                    hasEntered
                    || !STATION_ENTRY_ENABLED
                    || !routeWarmupComplete
                    || routeHandoffActive
                }
            >
                <TrainJourneyController
                    active={hasEntered && TRAIN_ROUTE_ENABLED}
                    phase={journeyPhase}
                    onPhaseChange={setJourneyPhase}
                    onActiveDestinationChange={setActiveDestinationId}
                    setCameraOverride={setCameraOverride}
                    intentHandlerRef={journeyIntentRef}
                    destinationRequestRef={destinationRequestRef}
                    onEnterRoom={enterRoom}
                    onExitRoom={exitRoom}
                />
                <InfiniteCorridorManager
                    onDoorEnter={handleDoorEnter}
                    hideDoorsForSegments={hasEntered ? [] : [-1]}
                    clipSegmentNeg1={!hasEntered}
                    setCameraOverride={setCameraOverride}
                    journey={journeyVisualState}
                    onJourneyIntent={handleJourneyIntent}
                    onDestinationDoorRequest={handleDestinationDoorRequest}
                    onConnectionDoorOpen={handleConnectionDoorOpen}
                    lowDetail={isLowTier}
                />
            </group>

            {/* === TELEPORT ROOM (renders room directly during teleportation) === */}
            <TeleportRoom />
        </>
    );
};

export default Experience;
