import { useRef, useState } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { Edges, Text } from '@react-three/drei';
import * as THREE from 'three';

import {
    buildWallSections,
    getCarriageNumberDisplayLayout
} from '../../../utils/trainCarriageGeometry';
import {
    createTrainMotionState,
    stepTrainSuspension
} from '../../../utils/trainMotion';
import LiminalSideDoorPortal from './LiminalSideDoorPortal';
import CarriageWindowView from './CarriageWindowView';
import LineArtCarriageFloor from './LineArtCarriageFloor';
import CarriageFurnishingLayer from './CarriageFurnishingLayer';
import { TRAIN_CARRIAGE_FLOOR_Y } from './trainInteriorStyle';
import { TRAIN_LINE_COLORS } from './trainLineStyle';
import {
    getConnectionDoorId,
    isConnectionDoorNear
} from '../../../utils/trainConnectionDoors';

const CARRIAGE_WIDTH = 7;
const CARRIAGE_WALL_HEIGHT = 2.34;
const CARRIAGE_WALL_Y = -0.58;
const WALL_THICKNESS = 0.14;
const CONNECTION_DOOR_PANEL_WIDTH = 1.12;
const CONNECTION_DOOR_CLOSED_X = 0.55;

const OutlinedBox = ({
    args,
    position = [0, 0, 0],
    rotation = [0, 0, 0],
    color = TRAIN_LINE_COLORS.paper,
    lineColor = TRAIN_LINE_COLORS.ink,
    children,
    ...props
}) => (
    <mesh position={position} rotation={rotation} {...props}>
        <boxGeometry args={args} />
        <meshBasicMaterial color={color} />
        <Edges color={lineColor} threshold={15} />
        {children}
    </mesh>
);

const TrainDisplay = ({
    display,
    position,
    rotation = [0, 0, 0],
    width = 2.5,
    height = 0.82
}) => (
    <group position={position} rotation={rotation}>
        <OutlinedBox
            args={[width, height, 0.08]}
            color={TRAIN_LINE_COLORS.paperDark}
        />
        <Text
            position={[0, height * 0.2, 0.05]}
            fontSize={height < 0.8 ? 0.12 : 0.15}
            color={TRAIN_LINE_COLORS.ink}
            anchorX="center"
            anchorY="middle"
        >
            {display.title}
        </Text>
        {display.lines.map((line, index) => (
            <Text
                key={`${display.id}-${line}`}
                position={[0, -0.08 - (index * 0.16), 0.05]}
                fontSize={0.1}
                color={TRAIN_LINE_COLORS.graphite}
                anchorX="center"
                anchorY="middle"
            >
                {line}
            </Text>
        ))}
    </group>
);

const CarriageMotionRig = ({ movementFactor, children }) => {
    const groupRef = useRef();
    const suspensionRef = useRef(null);

    if (suspensionRef.current == null) {
        suspensionRef.current = createTrainMotionState(movementFactor);
    }

    useFrame(({ clock }, delta) => {
        if (!groupRef.current) return;

        const suspension = stepTrainSuspension(suspensionRef.current, {
            elapsedTime: clock.getElapsedTime(),
            delta,
            movementFactor
        });

        groupRef.current.position.y = suspension.vertical;
        groupRef.current.rotation.z = suspension.lean;
    });

    return <group ref={groupRef}>{children}</group>;
};

const RoofRib = ({ localZ }) => {
    const profile = [
        { x: -2.9, y: 0.76, length: 1.15, rotationZ: 0.42 },
        { x: -1.92, y: 1.18, length: 1.08, rotationZ: 0.32 },
        { x: -0.82, y: 1.47, length: 1.18, rotationZ: 0.16 },
        { x: 0, y: 1.57, length: 0.72, rotationZ: 0 },
        { x: 0.82, y: 1.47, length: 1.18, rotationZ: -0.16 },
        { x: 1.92, y: 1.18, length: 1.08, rotationZ: -0.32 },
        { x: 2.9, y: 0.76, length: 1.15, rotationZ: -0.42 }
    ];

    return (
        <group position={[0, 0, localZ]}>
            {profile.map((beam) => (
                <OutlinedBox
                    key={`roof-beam-${beam.x}`}
                    args={[beam.length, 0.1, 0.2]}
                    position={[beam.x, beam.y, 0]}
                    rotation={[0, 0, beam.rotationZ]}
                    color={TRAIN_LINE_COLORS.paperDark}
                />
            ))}
        </group>
    );
};

const createCarriageEndWallUpperShape = () => {
    const shape = new THREE.Shape();

    shape.moveTo(-1.32, 0.86);
    shape.lineTo(-1.32, 1.34);
    shape.lineTo(-0.82, 1.47);
    shape.lineTo(0, 1.57);
    shape.lineTo(0.82, 1.47);
    shape.lineTo(1.32, 1.34);
    shape.lineTo(1.32, 0.86);
    shape.closePath();

    return shape;
};

const CARRIAGE_END_WALL_UPPER_GEOMETRY = new THREE.ExtrudeGeometry(
    createCarriageEndWallUpperShape(),
    {
        depth: 0.34,
        bevelEnabled: false,
        curveSegments: 1
    }
);
CARRIAGE_END_WALL_UPPER_GEOMETRY.translate(0, 0, -0.17);

const CarriageConnection = ({ localZ }) => (
    <group position={[0, 0, localZ]}>
        <OutlinedBox
            name="inter-carriage-end-wall-left"
            args={[2.14, 2.95, 0.2]}
            position={[-2.39, -0.24, 0]}
            color={TRAIN_LINE_COLORS.paper}
        />
        <OutlinedBox
            name="inter-carriage-end-wall-right"
            args={[2.14, 2.95, 0.2]}
            position={[2.39, -0.24, 0]}
            color={TRAIN_LINE_COLORS.paper}
        />
        <OutlinedBox args={[0.18, 2.65, 0.34]} position={[-1.22, -0.35, 0]} />
        <OutlinedBox args={[0.18, 2.65, 0.34]} position={[1.22, -0.35, 0]} />
        <mesh
            name="inter-carriage-end-wall-upper"
            geometry={CARRIAGE_END_WALL_UPPER_GEOMETRY}
        >
            <meshBasicMaterial color={TRAIN_LINE_COLORS.paper} />
            <Edges color={TRAIN_LINE_COLORS.ink} threshold={15} />
        </mesh>
        <OutlinedBox args={[2.62, 0.18, 0.4]} position={[0, 0.95, 0]} />
        <Text
            position={[0, 1.18, 0.2]}
            fontSize={0.1}
            color={TRAIN_LINE_COLORS.ink}
            anchorX="center"
        >
            INTER-CARRIAGE CONNECTION
        </Text>
    </group>
);

const InterCarriageDoor = ({ localZ, segmentIndex, opened, onOpen }) => {
    const { camera } = useThree();
    const leftPanelRef = useRef();
    const rightPanelRef = useRef();
    const isNearRef = useRef(false);
    const [isNear, setIsNear] = useState(false);

    useFrame((_, delta) => {
        const nextIsNear = isConnectionDoorNear(camera.position.z, segmentIndex);
        if (nextIsNear !== isNearRef.current) {
            isNearRef.current = nextIsNear;
            setIsNear(nextIsNear);
        }

        const leftTarget = opened ? -1.78 : -CONNECTION_DOOR_CLOSED_X;
        const rightTarget = opened ? 1.78 : CONNECTION_DOOR_CLOSED_X;
        if (leftPanelRef.current) {
            leftPanelRef.current.position.x = THREE.MathUtils.damp(
                leftPanelRef.current.position.x,
                leftTarget,
                5,
                delta
            );
        }
        if (rightPanelRef.current) {
            rightPanelRef.current.position.x = THREE.MathUtils.damp(
                rightPanelRef.current.position.x,
                rightTarget,
                5,
                delta
            );
        }
    });

    const handleClick = (event) => {
        event.stopPropagation();
        if (isNear && !opened) onOpen?.(segmentIndex);
    };

    return (
        <group
            name={getConnectionDoorId(segmentIndex)}
            position={[0, 0, localZ]}
            onClick={handleClick}
            userData={{ segmentIndex, opened }}
        >
            <CarriageConnection localZ={0} />
            <mesh ref={leftPanelRef} position={[-CONNECTION_DOOR_CLOSED_X, -0.35, 0.05]}>
                <boxGeometry args={[CONNECTION_DOOR_PANEL_WIDTH, 2.42, 0.16]} />
                <meshBasicMaterial color={TRAIN_LINE_COLORS.paperDark} />
                <Edges color={TRAIN_LINE_COLORS.ink} threshold={15} />
            </mesh>
            <mesh ref={rightPanelRef} position={[CONNECTION_DOOR_CLOSED_X, -0.35, 0.05]}>
                <boxGeometry args={[CONNECTION_DOOR_PANEL_WIDTH, 2.42, 0.16]} />
                <meshBasicMaterial color={TRAIN_LINE_COLORS.paperDark} />
                <Edges color={TRAIN_LINE_COLORS.ink} threshold={15} />
            </mesh>
            {isNear && !opened && (
                <group position={[0, 0.05, 0.2]}>
                    <OutlinedBox
                        args={[1.52, 0.46, 0.05]}
                        color={TRAIN_LINE_COLORS.paper}
                    />
                    <Text
                        position={[0, 0, 0.035]}
                        fontSize={0.13}
                        color={TRAIN_LINE_COLORS.ink}
                        anchorX="center"
                        anchorY="middle"
                    >
                        CLICK TO OPEN
                    </Text>
                </group>
            )}
        </group>
    );
};

const TrainCarriage = ({
    zStart,
    length,
    config,
    journeyPhase = 'riding',
    movementFactor = 1,
    activeDestinationId = null,
    openConnectionIds = [],
    onJourneyIntent,
    onDestinationDoorRequest,
    onConnectionDoorOpen,
    floorMaterials,
    furnishingResources,
    lowDetail = false
}) => {
    const centerZ = zStart - (length / 2);
    const wallX = CARRIAGE_WIDTH / 2;
    const leftWallSections = buildWallSections('left', config.doors, length);
    const rightWallSections = buildWallSections('right', config.doors, length);
    const carriageNumberDisplayLayout = getCarriageNumberDisplayLayout(
        length,
        wallX,
        WALL_THICKNESS
    );
    const ribPositions = Array.from(
        { length: Math.floor(length / 8) },
        (_, index) => (length / 2) - 4 - (index * 8)
    );
    const seatingBays = Array.from(
        { length: Math.floor(length / 9) },
        (_, index) => (length / 2) - 7 - (index * 9)
    ).filter((localZ) => {
        if (!config.destination) return true;
        const destinationLocalZ = config.destination.relativeZ + (length / 2) + 2;
        return Math.abs(localZ - destinationLocalZ) > 3.8;
    });

    return (
        <group
            position={[0, 0, centerZ]}
            userData={{ carriageId: config.id, segmentIndex: config.segmentIndex }}
        >
            <CarriageMotionRig movementFactor={movementFactor}>
                <LineArtCarriageFloor
                    materials={floorMaterials}
                    centerX={0}
                    centerZ={0}
                    length={length}
                    floorCenterY={TRAIN_CARRIAGE_FLOOR_Y}
                    lowDetail={lowDetail}
                />

                <CarriageFurnishingLayer
                    config={config}
                    length={length}
                    resources={furnishingResources}
                    lowDetail={lowDetail}
                />

                {leftWallSections.map((section, index) => (
                    <OutlinedBox
                        key={`left-wall-${index}`}
                        args={[WALL_THICKNESS, CARRIAGE_WALL_HEIGHT, section.length]}
                        position={[
                            -wallX,
                            CARRIAGE_WALL_Y,
                            section.centerZ + (length / 2)
                        ]}
                        color={TRAIN_LINE_COLORS.paper}
                    />
                ))}

                {rightWallSections.map((section, index) => (
                    <OutlinedBox
                        key={`right-wall-${index}`}
                        args={[WALL_THICKNESS, CARRIAGE_WALL_HEIGHT, section.length]}
                        position={[
                            wallX,
                            CARRIAGE_WALL_Y,
                            section.centerZ + (length / 2)
                        ]}
                        color={TRAIN_LINE_COLORS.paper}
                    />
                ))}

                <mesh
                    position={[0, 0.48, 0]}
                    rotation={[-Math.PI / 2, 0, 0]}
                    scale={[1, 1, 0.38]}
                >
                    <cylinderGeometry
                        args={[3.46, 3.46, length, lowDetail ? 8 : 14, 1, true, -Math.PI / 2, Math.PI]}
                    />
                    <meshBasicMaterial color={TRAIN_LINE_COLORS.paper} side={THREE.DoubleSide} />
                    <Edges color={TRAIN_LINE_COLORS.ink} threshold={12} />
                </mesh>

                {ribPositions.map((localZ) => (
                    <group key={`rib-${localZ}`} position={[0, 0, localZ]}>
                        <OutlinedBox
                            args={[0.16, CARRIAGE_WALL_HEIGHT, 0.16]}
                            position={[-wallX + 0.09, CARRIAGE_WALL_Y, 0]}
                            color={TRAIN_LINE_COLORS.paperDark}
                        />
                        <OutlinedBox
                            args={[0.16, CARRIAGE_WALL_HEIGHT, 0.16]}
                            position={[wallX - 0.09, CARRIAGE_WALL_Y, 0]}
                            color={TRAIN_LINE_COLORS.paperDark}
                        />
                        <OutlinedBox
                            args={[1.65, 0.08, 0.52]}
                            position={[0, 1.48, 0]}
                            color="#f0efe9"
                        />
                        <mesh position={[0, 1.43, 0.01]}>
                            <boxGeometry args={[1.22, 0.025, 0.32]} />
                            <meshBasicMaterial color="#b9b8b2" />
                        </mesh>
                    </group>
                ))}

                {ribPositions.map((localZ) => (
                    <RoofRib key={`roof-rib-${localZ}`} localZ={localZ} />
                ))}

                <CarriageWindowView
                    length={length}
                    door={config.doors[0]}
                    movementFactor={movementFactor}
                    lowDetail={lowDetail}
                />

                {!lowDetail && ribPositions.filter((_, index) => index % 2 === 0).map((localZ) => (
                    <group key={`handrail-${localZ}`} position={[0, 0, localZ]}>
                        <OutlinedBox
                            args={[0.06, 2.3, 0.06]}
                            position={[-1.72, -0.25, 0]}
                            color={TRAIN_LINE_COLORS.paperDark}
                        />
                        <OutlinedBox
                            args={[0.06, 2.3, 0.06]}
                            position={[1.72, -0.25, 0]}
                            color={TRAIN_LINE_COLORS.paperDark}
                        />
                    </group>
                ))}

                {seatingBays.map((localZ) => (
                    <group key={`seating-bay-${localZ}`} position={[0, 0, localZ]}>
                        {[-1, 1].map((side) => (
                            <group key={`seat-side-${side}`}>
                                <OutlinedBox
                                    args={[0.92, 0.14, 4.1]}
                                    position={[side * 2.82, -1.23, 0]}
                                    color="#c4c3bd"
                                />
                                <OutlinedBox
                                    args={[0.12, 0.86, 4.1]}
                                    position={[side * 3.18, -0.82, 0]}
                                    color="#cccbc5"
                                />
                            </group>
                        ))}
                    </group>
                ))}

                <CarriageConnection localZ={(length / 2) - 0.35} />
                <InterCarriageDoor
                    localZ={(-length / 2) + 0.35}
                    segmentIndex={config.segmentIndex}
                    opened={openConnectionIds.includes(
                        getConnectionDoorId(config.segmentIndex)
                    )}
                    onOpen={onConnectionDoorOpen}
                />

                <TrainDisplay
                    display={config.displays[0]}
                    position={carriageNumberDisplayLayout.position}
                    rotation={carriageNumberDisplayLayout.rotation}
                    width={carriageNumberDisplayLayout.width}
                    height={carriageNumberDisplayLayout.height}
                />

                <TrainDisplay
                    display={config.displays[1]}
                    position={[0, 1.22, (length / 2) - 10]}
                    width={2.45}
                    height={0.68}
                />
            </CarriageMotionRig>

            {config.destination && (
                <LiminalSideDoorPortal
                    destination={config.destination}
                    localZ={config.destination.relativeZ + (length / 2) + 2}
                    journeyPhase={journeyPhase}
                    activeDestinationId={activeDestinationId}
                    onJourneyIntent={onJourneyIntent}
                    onDestinationDoorRequest={onDestinationDoorRequest}
                    lowDetail={lowDetail}
                />
            )}
        </group>
    );
};

export default TrainCarriage;
