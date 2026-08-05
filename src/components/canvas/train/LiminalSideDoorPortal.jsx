import { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { Edges, Text, useTexture } from '@react-three/drei';
import * as THREE from 'three';

import RoomInterior from '../corridor/RoomInterior';
import { useScene } from '../../../context/SceneContext';
import { TRAIN_JOURNEY_PHASES } from '../../../utils/trainJourneyState';
import {
    getTrainDestinationWorldZ,
    getTrainSideDirection
} from '../../../config/trainConfig';
import { TRAIN_LINE_COLORS } from './trainLineStyle';
import {
    createWoodRevealMaterial,
    setWoodReveal
} from './trainDoorWoodMaterial';
import {
    LIMINAL_DOOR_DECAL_PATH,
    createTrainDoorDecalMaterials,
    setTrainDoorDecalReveal
} from './trainDoorDecalMaterial';

const WALL_X = 3.5;
const FLOOR_Y = -1.75;
const ROOM_CORRIDOR_Y_OFFSET = -0.32;

const OutlinedBox = ({
    args,
    position,
    color = TRAIN_LINE_COLORS.paper,
    material,
    ...props
}) => (
    <mesh position={position} {...props}>
        <boxGeometry args={args} />
        {material
            ? <primitive object={material} attach="material" />
            : <meshBasicMaterial color={color} />}
        <Edges color={TRAIN_LINE_COLORS.ink} threshold={15} />
    </mesh>
);

const LiminalSideDoorPortal = ({
    destination,
    localZ,
    journeyPhase,
    activeDestinationId,
    onJourneyIntent,
    onDestinationDoorRequest
}) => {
    const { camera } = useThree();
    const { currentRoom, exitRequested } = useScene();
    const woodTexture = useTexture('/textures/corridor/floor_wood.webp');
    const decalTexture = useTexture(LIMINAL_DOOR_DECAL_PATH);
    const leftPanelRef = useRef();
    const rightPanelRef = useRef();
    const isNearRef = useRef(false);
    const isHoveredRef = useRef(false);
    const revealRef = useRef(0);
    const [isNear, setIsNear] = useState(false);
    const sideDirection = getTrainSideDirection(destination);
    const isActive = activeDestinationId === destination.id;
    const isOpen = isActive && [
        TRAIN_JOURNEY_PHASES.DOOR_OPENING,
        TRAIN_JOURNEY_PHASES.DOOR_OPEN,
        TRAIN_JOURNEY_PHASES.DISEMBARKING,
        TRAIN_JOURNEY_PHASES.DESTINATION,
        TRAIN_JOURNEY_PHASES.RETURNING
    ].includes(journeyPhase);
    const roomVisible = isActive && [
        TRAIN_JOURNEY_PHASES.DOOR_OPENING,
        TRAIN_JOURNEY_PHASES.DOOR_OPEN,
        TRAIN_JOURNEY_PHASES.DISEMBARKING,
        TRAIN_JOURNEY_PHASES.DESTINATION,
        TRAIN_JOURNEY_PHASES.RETURNING
    ].includes(journeyPhase);
    const woodMaterials = useMemo(() => {
        const door = createWoodRevealMaterial(woodTexture, '#d0cfc9');
        const frame = createWoodRevealMaterial(woodTexture, TRAIN_LINE_COLORS.paper);
        const marker = createWoodRevealMaterial(woodTexture, '#ecebe5');

        return {
            door,
            frame,
            marker,
            all: [door, frame, marker],
            reveal: [door]
        };
    }, [woodTexture]);
    const decalMaterials = useMemo(
        () => createTrainDoorDecalMaterials(decalTexture, sideDirection),
        [decalTexture, sideDirection]
    );

    useEffect(() => {
        return () => {
            woodMaterials.all.forEach((material) => material.dispose());
            decalMaterials.all.forEach((material) => material.dispose());
            if (isHoveredRef.current) document.body.style.cursor = '';
        };
    }, [decalMaterials, woodMaterials]);

    useEffect(() => {
        if (
            !isActive
            || currentRoom !== destination.roomId
            || !exitRequested
            || journeyPhase !== TRAIN_JOURNEY_PHASES.DESTINATION
        ) {
            return;
        }

        onJourneyIntent?.('room-exit');
    }, [
        currentRoom,
        destination.roomId,
        exitRequested,
        isActive,
        journeyPhase,
        onJourneyIntent
    ]);

    useFrame((_, delta) => {
        const doorWorldZ = getTrainDestinationWorldZ(destination);
        const nextIsNear = (
            journeyPhase === TRAIN_JOURNEY_PHASES.RIDING
            && Math.abs(camera.position.z - doorWorldZ) <= destination.interactionDistance
            && Math.abs(camera.position.x) < 1.5
        );
        if (nextIsNear !== isNearRef.current) {
            isNearRef.current = nextIsNear;
            setIsNear(nextIsNear);
        }

        const leftTarget = isOpen ? -1.82 : -0.64;
        const rightTarget = isOpen ? 1.82 : 0.64;

        if (leftPanelRef.current) {
            leftPanelRef.current.position.z = THREE.MathUtils.damp(
                leftPanelRef.current.position.z,
                leftTarget,
                5,
                delta
            );
        }

        if (rightPanelRef.current) {
            rightPanelRef.current.position.z = THREE.MathUtils.damp(
                rightPanelRef.current.position.z,
                rightTarget,
                5,
                delta
            );
        }

        revealRef.current = THREE.MathUtils.damp(
            revealRef.current,
            isHoveredRef.current || isActive || isOpen ? 1 : 0,
            8,
            delta
        );
        setWoodReveal(woodMaterials.reveal, revealRef.current);
        setTrainDoorDecalReveal(decalMaterials.all, revealRef.current);
    });

    const handleDoorClick = (event) => {
        event.stopPropagation();

        if (journeyPhase === TRAIN_JOURNEY_PHASES.RIDING) {
            onDestinationDoorRequest?.(destination.id);
            return;
        }

        if (isActive && journeyPhase === TRAIN_JOURNEY_PHASES.DOOR_OPEN) {
            onJourneyIntent?.('forward');
        }
    };

    const handlePointerOver = (event) => {
        event.stopPropagation();
        isHoveredRef.current = true;
        document.body.style.cursor = 'pointer';
    };

    const handlePointerOut = (event) => {
        event.stopPropagation();
        isHoveredRef.current = false;
        document.body.style.cursor = '';
    };

    const prompt = isActive && journeyPhase === TRAIN_JOURNEY_PHASES.ARRIVING
        ? 'ALIGNING WITH DOOR'
        : isActive && journeyPhase === TRAIN_JOURNEY_PHASES.DOOR_OPEN
            ? `ENTER ${destination.label}`
            : isNear
                ? `CLICK TO OPEN · ${destination.label}`
                : destination.label;

    return (
        <group
            position={[sideDirection * WALL_X, 0, localZ]}
            userData={{ destinationId: destination.id, spaceKind: destination.spaceKind }}
        >
            {roomVisible && (
                <group
                    name={`${destination.id}-existing-room`}
                    position={[0, ROOM_CORRIDOR_Y_OFFSET, 0]}
                    rotation={[0, sideDirection * -Math.PI / 2, 0]}
                >
                    <RoomInterior
                        label={destination.roomLabel}
                        showRoom={roomVisible}
                        isExiting={journeyPhase === TRAIN_JOURNEY_PHASES.RETURNING}
                    />
                </group>
            )}

            <OutlinedBox
                args={[0.18, 2.95, 0.18]}
                position={[0, -0.28, -1.42]}
                material={woodMaterials.frame}
            />
            <OutlinedBox
                args={[0.18, 2.95, 0.18]}
                position={[0, -0.28, 1.42]}
                material={woodMaterials.frame}
            />
            <OutlinedBox
                args={[0.18, 0.2, 3.02]}
                position={[0, 1.18, 0]}
                material={woodMaterials.frame}
            />
            <OutlinedBox
                args={[0.5, 0.12, 2.74]}
                position={[0.25, FLOOR_Y + 0.07, 0]}
                color="#b3b2ac"
            />

            <mesh
                ref={leftPanelRef}
                position={[0.02, -0.35, -0.64]}
                onClick={handleDoorClick}
                onPointerOver={handlePointerOver}
                onPointerOut={handlePointerOut}
            >
                <boxGeometry args={[0.12, 2.72, 1.26]} />
                <primitive object={woodMaterials.door} attach="material" />
                <Edges color={TRAIN_LINE_COLORS.ink} threshold={15} />
                <mesh
                    name="side-door-decal-left"
                    position={[sideDirection * -0.061, 0, 0]}
                    rotation={[0, sideDirection * -Math.PI / 2, 0]}
                >
                    <planeGeometry args={[1.24, 2.66]} />
                    <primitive object={decalMaterials.left} attach="material" />
                </mesh>
            </mesh>
            <mesh
                ref={rightPanelRef}
                position={[0.02, -0.35, 0.64]}
                onClick={handleDoorClick}
                onPointerOver={handlePointerOver}
                onPointerOut={handlePointerOut}
            >
                <boxGeometry args={[0.12, 2.72, 1.26]} />
                <primitive object={woodMaterials.door} attach="material" />
                <Edges color={TRAIN_LINE_COLORS.ink} threshold={15} />
                <mesh
                    name="side-door-decal-right"
                    position={[sideDirection * -0.061, 0, 0]}
                    rotation={[0, sideDirection * -Math.PI / 2, 0]}
                >
                    <planeGeometry args={[1.24, 2.66]} />
                    <primitive object={decalMaterials.right} attach="material" />
                </mesh>
            </mesh>

            <group
                name="side-door-destination-marker"
                position={[sideDirection * -0.14, 0.58, -2.12]}
                rotation={[0, sideDirection * -Math.PI / 2, 0]}
            >
                <OutlinedBox
                    args={[1.42, 0.52, 0.06]}
                    position={[0, 0, 0]}
                    material={woodMaterials.marker}
                />
                <Text
                    position={[0, 0.11, 0.04]}
                    fontSize={0.095}
                    color={TRAIN_LINE_COLORS.graphite}
                    anchorX="center"
                >
                    LIMINAL EXIT
                </Text>
                <Text
                    position={[0, -0.1, 0.04]}
                    fontSize={0.15}
                    color={TRAIN_LINE_COLORS.ink}
                    anchorX="center"
                >
                    {destination.label}
                </Text>
                <mesh
                    name="side-door-destination-marker-hit-area"
                    position={[0, 0, 0.075]}
                    onClick={handleDoorClick}
                    onPointerOver={handlePointerOver}
                    onPointerOut={handlePointerOut}
                >
                    <boxGeometry args={[1.42, 0.52, 0.04]} />
                    <meshBasicMaterial
                        transparent
                        opacity={0}
                        depthWrite={false}
                        colorWrite={false}
                    />
                </mesh>
            </group>

            <Text
                position={[sideDirection * -0.12, 1.45, 0]}
                rotation={[0, sideDirection * -Math.PI / 2, 0]}
                fontSize={0.13}
                color={TRAIN_LINE_COLORS.ink}
                anchorX="center"
            >
                {prompt}
            </Text>

            <mesh
                position={[sideDirection * 0.25, -0.28, 0]}
                onClick={handleDoorClick}
                visible={isNear || (isActive && journeyPhase === TRAIN_JOURNEY_PHASES.DOOR_OPEN)}
            >
                <boxGeometry args={[0.35, 2.8, 2.7]} />
                <meshBasicMaterial transparent opacity={0} depthWrite={false} />
            </mesh>
        </group>
    );
};

export default LiminalSideDoorPortal;
