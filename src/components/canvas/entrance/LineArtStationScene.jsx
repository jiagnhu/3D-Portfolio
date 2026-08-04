import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { Edges } from '@react-three/drei';
import * as THREE from 'three';

import {
    createLineArtMaterials,
    disposeLineArtMaterials,
    INK_BLACK,
    INK_GRAY,
    PAPER_WHITE
} from './lineArtMaterials';
import {
    getLineArtCameraPose,
    getLineArtDoorOpen,
    getLineArtParallaxWeight,
    getLineArtPhase,
    getLineArtPointerTarget,
    STATION_ENTRY_LAYOUT,
    STATION_ENTRY_MOTION,
    STATION_ENTRY_PARALLAX
} from '../../../config/stationEntrySceneConfig';
import LineArtCarriageFloor from '../train/LineArtCarriageFloor';
import { TRAIN_CARRIAGE_FLOOR_Y } from '../train/trainInteriorStyle';

const {
    FLOOR_Y,
    TRACK_BED_Y,
    SLEEPER_Y,
    RAIL_Y,
    RAIL_HEIGHT,
    TRAIN_WHEEL_Y,
    TRAIN_WHEEL_RADIUS,
    TRAIN_CENTER_X,
    TRAIN_SIDE_X,
    TRAIN_START_Z,
    TRAIN_END_Z,
    SIDE_DOOR_Z,
    SIDE_DOOR_WIDTH,
    ARCH_Z,
    LAMP_Z,
    WINDOW_Z,
    BENCH_Z
} = STATION_ENTRY_LAYOUT;
const TRAIN_LENGTH = TRAIN_START_Z - TRAIN_END_Z;
const TRAIN_CENTER_Z = (TRAIN_START_Z + TRAIN_END_Z) / 2;
const TRAIN_WHEEL_Z = Object.freeze([-5, -16, -27, -38, -49, -60]);
const SIDE_DOOR_MIN_Z = SIDE_DOOR_Z - (SIDE_DOOR_WIDTH / 2);
const SIDE_DOOR_MAX_Z = SIDE_DOOR_Z + (SIDE_DOOR_WIDTH / 2);
const SIDE_FRONT_LENGTH = TRAIN_START_Z - SIDE_DOOR_MAX_Z;
const SIDE_FRONT_CENTER_Z = SIDE_DOOR_MAX_Z + (SIDE_FRONT_LENGTH / 2);
const SIDE_REAR_LENGTH = SIDE_DOOR_MIN_Z - TRAIN_END_Z;
const SIDE_REAR_CENTER_Z = TRAIN_END_Z + (SIDE_REAR_LENGTH / 2);

const Material = ({ value }) => <primitive object={value} attach="material" />;

const applyInstanceTransforms = (mesh, transforms) => {
    if (!mesh) return;
    const matrix = new THREE.Matrix4();
    const position = new THREE.Vector3();
    const rotation = new THREE.Euler();
    const quaternion = new THREE.Quaternion();
    const scale = new THREE.Vector3();

    transforms.forEach((transform, index) => {
        position.fromArray(transform.position ?? [0, 0, 0]);
        rotation.fromArray(transform.rotation ?? [0, 0, 0]);
        quaternion.setFromEuler(rotation);
        scale.fromArray(transform.scale ?? [1, 1, 1]);
        matrix.compose(position, quaternion, scale);
        mesh.setMatrixAt(index, matrix);
    });
    mesh.instanceMatrix.needsUpdate = true;
};

const OutlinedBox = ({
    args,
    position,
    rotation,
    material,
    edgeColor = INK_BLACK,
    edgeOpacity = 0.82,
    threshold = 15,
    children
}) => (
    <mesh position={position} rotation={rotation}>
        <boxGeometry args={args} />
        <Material value={material} />
        <Edges
            color={edgeColor}
            threshold={threshold}
            transparent={edgeOpacity < 1}
            opacity={edgeOpacity}
        />
        {children}
    </mesh>
);

const PerspectiveLineField = () => {
    const geometry = useMemo(() => {
        const positions = [];
        const vanishingX = -1.1;
        const vanishingZ = -86;

        [-9.5, -8.1, -6.7, -5.3, -3.9, -2.5, -1.1, 0.2].forEach((x) => {
            positions.push(x, FLOOR_Y + 0.025, 25, vanishingX, FLOOR_Y + 0.025, vanishingZ);
        });

        for (let z = 22; z > -76; z -= 4.2) {
            positions.push(-9.6, FLOOR_Y + 0.03, z, 0.35, FLOOR_Y + 0.03, z);
        }

        return new THREE.BufferGeometry().setAttribute(
            'position',
            new THREE.Float32BufferAttribute(positions, 3)
        );
    }, []);

    useEffect(() => () => geometry.dispose(), [geometry]);

    return (
        <lineSegments geometry={geometry}>
            <lineBasicMaterial color={INK_GRAY} transparent opacity={0.48} toneMapped={false} />
        </lineSegments>
    );
};

const BrickLineField = () => {
    const geometry = useMemo(() => {
        const positions = [];
        const wallFaceX = -9.765;
        const rowHeight = 0.42;
        const brickLength = 1.15;
        const bottomY = -1.47;

        for (let rowIndex = 0; bottomY + (rowIndex * rowHeight) <= 3.8; rowIndex += 1) {
            const rowY = bottomY + (rowIndex * rowHeight);
            positions.push(wallFaceX, rowY, 14, wallFaceX, rowY, -78);

            const jointOffset = rowIndex % 2 === 0 ? 0 : brickLength / 2;
            for (let z = 13 - jointOffset; z >= -78; z -= brickLength) {
                positions.push(wallFaceX, rowY, z, wallFaceX, rowY + rowHeight, z);
            }
        }
        return new THREE.BufferGeometry().setAttribute(
            'position',
            new THREE.Float32BufferAttribute(positions, 3)
        );
    }, []);

    useEffect(() => () => geometry.dispose(), [geometry]);

    return (
        <lineSegments geometry={geometry}>
            <lineBasicMaterial color={INK_GRAY} transparent opacity={0.48} toneMapped={false} />
        </lineSegments>
    );
};

const BrickWearField = () => {
    const geometry = useMemo(() => {
        const wallFaceX = -9.755;
        const marks = [
            [2.8, 3.2, 2.55, 2.92],
            [2.55, 2.92, 2.68, 2.66],
            [2.68, 2.66, 2.38, 2.41],
            [0.65, -10.4, 0.38, -10.68],
            [0.38, -10.68, 0.51, -11.02],
            [1.75, -23.2, 1.5, -23.52],
            [1.5, -23.52, 1.66, -23.82],
            [-0.7, -38.1, -0.92, -38.46],
            [-0.92, -38.46, -0.74, -38.78],
            [2.2, -52.4, 1.91, -52.68],
            [1.91, -52.68, 2.04, -53.02]
        ];
        const positions = marks.flatMap(([startY, startZ, endY, endZ]) => (
            [wallFaceX, startY, startZ, wallFaceX, endY, endZ]
        ));

        return new THREE.BufferGeometry().setAttribute(
            'position',
            new THREE.Float32BufferAttribute(positions, 3)
        );
    }, []);

    useEffect(() => () => geometry.dispose(), [geometry]);

    return (
        <lineSegments geometry={geometry}>
            <lineBasicMaterial color={INK_BLACK} transparent opacity={0.34} toneMapped={false} />
        </lineSegments>
    );
};

const StationClock = ({ materials }) => {
    const hourHandRef = useRef();
    const minuteHandRef = useRef();
    const secondHandRef = useRef();

    useFrame((state) => {
        const elapsedTime = state.clock.elapsedTime;
        if (hourHandRef.current) {
            hourHandRef.current.rotation.z = (Math.PI / 3) - (elapsedTime * (Math.PI / 21600));
        }
        if (minuteHandRef.current) {
            minuteHandRef.current.rotation.z = -elapsedTime * (Math.PI / 1800);
        }
        if (secondHandRef.current) {
            secondHandRef.current.rotation.z = -elapsedTime * (Math.PI / 30);
        }
    });

    return (
        <group position={[-1.4, 3.45, -8.5]}>
            <mesh position={[0, 0, -0.08]} rotation={[Math.PI / 2, 0, 0]}>
                <cylinderGeometry args={[1.05, 1.05, 0.18, 48]} />
                <Material value={materials.paper} />
                <Edges color={INK_BLACK} threshold={12} />
            </mesh>
            <mesh position={[0, 0, 0.05]}>
                <circleGeometry args={[0.94, 48]} />
                <meshBasicMaterial map={materials.clockTexture} toneMapped={false} />
            </mesh>
            <group ref={hourHandRef}>
                <mesh position={[0, 0.23, 0.1]}>
                    <boxGeometry args={[0.052, 0.46, 0.018]} />
                    <Material value={materials.ink} />
                </mesh>
            </group>
            <group ref={minuteHandRef}>
                <mesh position={[0, 0.33, 0.105]}>
                    <boxGeometry args={[0.032, 0.66, 0.018]} />
                    <Material value={materials.ink} />
                </mesh>
            </group>
            <group ref={secondHandRef}>
                <mesh position={[0, 0.38, 0.11]}>
                    <boxGeometry args={[0.014, 0.76, 0.014]} />
                    <Material value={materials.ink} />
                </mesh>
            </group>
            <mesh position={[0, 0, 0.12]}>
                <circleGeometry args={[0.055, 20]} />
                <Material value={materials.ink} />
            </mesh>
        </group>
    );
};

const StationFixtures = ({ materials }) => (
    <group>
        <group position={[-5.1, 2.05, -12]}>
            <OutlinedBox args={[4.2, 1.7, 0.16]} material={materials.ink} />
            <mesh position={[0, 0, 0.09]}>
                <planeGeometry args={[3.95, 1.46]} />
                <meshBasicMaterial map={materials.stationSignTexture} toneMapped={false} />
            </mesh>
        </group>

        <StationClock materials={materials} />
    </group>
);

const StationBench = ({ materials, position }) => (
    <group position={position} rotation={[0, -Math.PI / 2, 0]}>
        <OutlinedBox
            args={[2.8, 0.14, 0.72]}
            position={[0, 0.72, 0]}
            material={materials.paper}
        />
        <OutlinedBox
            args={[2.75, 0.9, 0.12]}
            position={[0, 1.12, 0.3]}
            material={materials.paper}
        />
        {[-1.05, 1.05].map((x) => (
            <OutlinedBox
                key={`bench-leg-${x}`}
                args={[0.1, 0.66, 0.55]}
                position={[x, 0.33, 0]}
                material={materials.ink}
                edgeColor={INK_GRAY}
            />
        ))}
        {[-1.24, 1.24].map((x) => (
            <group key={`bench-arm-${x}`}>
                <OutlinedBox
                    args={[0.08, 0.08, 0.72]}
                    position={[x, 1, 0]}
                    material={materials.ink}
                    edgeColor={INK_GRAY}
                />
                <OutlinedBox
                    args={[0.08, 0.38, 0.08]}
                    position={[x, 0.84, -0.28]}
                    material={materials.ink}
                    edgeColor={INK_GRAY}
                />
            </group>
        ))}
    </group>
);

const PlatformProps = ({ materials }) => (
    <group>
        {BENCH_Z.map((z) => (
            <StationBench
                key={`platform-bench-${z}`}
                materials={materials}
                position={[-9.4, FLOOR_Y + 0.01, z]}
            />
        ))}

        {[
            [-8.55, -1.1, 2.1, 0.72, 1.15, 0.52],
            [-7.78, -1.2, 2.42, 0.82, 0.9, 0.6],
            [-8.7, -1.23, -15, 0.65, 0.72, 0.52]
        ].map(([x, y, z, width, height, depth], index) => (
            <group key={`case-${index}`} position={[x, y, z]} rotation={[0, index * 0.08, 0]}>
                <OutlinedBox args={[width, height, depth]} material={materials.paper} />
                <mesh position={[0, (height / 2) + 0.1, 0]}>
                    <torusGeometry args={[0.15, 0.025, 5, 12, Math.PI]} />
                    <Material value={materials.ink} />
                </mesh>
                <mesh position={[0, 0, (depth / 2) + 0.012]}>
                    <planeGeometry args={[width * 0.74, height * 0.72]} />
                    <Material value={materials.hatch} />
                </mesh>
            </group>
        ))}

        <OutlinedBox args={[0.7, 2.1, 1.5]} position={[-9.35, -0.35, -20]} material={materials.paper} />
        <OutlinedBox args={[1.5, 1.25, 1.2]} position={[-8.8, -1.05, -32]} material={materials.paper} />

        {[-5, -26, -47].map((z) => (
            <group key={`poster-${z}`} position={[-9.79, 0.45, z]} rotation={[0, Math.PI / 2, 0]}>
                <OutlinedBox args={[1.45, 2.05, 0.05]} material={materials.paper} />
                <mesh position={[0, 0, 0.03]}>
                    <planeGeometry args={[1.25, 1.85]} />
                    <Material value={materials.hatch} />
                </mesh>
            </group>
        ))}
    </group>
);

const LineArtPlatform = ({ materials }) => {
    const sleepersRef = useRef();
    const sleeperTransforms = useMemo(() => Array.from({ length: 72 }, (_, index) => ({
        position: [4, SLEEPER_Y, 24 - (index * 1.48)]
    })), []);

    useEffect(() => {
        applyInstanceTransforms(sleepersRef.current, sleeperTransforms);
    }, [sleeperTransforms]);

    return (
        <group>
            <OutlinedBox
                args={[10.1, 0.3, 120]}
                position={[-4.75, FLOOR_Y - 0.15, -34]}
                material={materials.paper}
                edgeColor={INK_GRAY}
                edgeOpacity={0.44}
            />
            <OutlinedBox
                args={[0.24, 0.07, 120]}
                position={[0.12, FLOOR_Y + 0.04, -34]}
                material={materials.ink}
            />
            <group name="platform-edge-fascia">
                <OutlinedBox
                    args={[0.3, FLOOR_Y - TRACK_BED_Y, 120]}
                    position={[0.16, (FLOOR_Y + TRACK_BED_Y) / 2, -34]}
                    material={materials.shade}
                    edgeColor={INK_BLACK}
                    edgeOpacity={0.72}
                />
                <mesh position={[-0.005, (FLOOR_Y + TRACK_BED_Y) / 2, -34]} rotation={[0, -Math.PI / 2, 0]}>
                    <planeGeometry args={[120, FLOOR_Y - TRACK_BED_Y - 0.08]} />
                    <Material value={materials.hatch} />
                </mesh>
            </group>

            <PerspectiveLineField />

            <OutlinedBox
                args={[0.34, 5.3, 120]}
                position={[-9.95, 0.82, -34]}
                material={materials.paper}
                edgeColor={INK_GRAY}
                edgeOpacity={0.5}
            />
            <BrickLineField />
            <BrickWearField />

            <mesh position={[4, TRACK_BED_Y, -35]}>
                <boxGeometry args={[7.5, 0.28, 122]} />
                <Material value={materials.shade} />
            </mesh>
            <instancedMesh ref={sleepersRef} args={[undefined, undefined, sleeperTransforms.length]}>
                <boxGeometry args={[6.4, 0.1, 0.18]} />
                <Material value={materials.ink} />
            </instancedMesh>
            {[2.35, 5.65].map((x) => (
                <OutlinedBox
                    key={`rail-${x}`}
                    args={[0.12, RAIL_HEIGHT, 122]}
                    position={[x, RAIL_Y, -35]}
                    material={materials.paper}
                />
            ))}

            <mesh position={[-5.2, FLOOR_Y + 0.025, -31]} rotation={[-Math.PI / 2, 0, 0.05]}>
                <planeGeometry args={[6.5, 70]} />
                <Material value={materials.hatch} />
            </mesh>

            {[-9.64, -9.38].map((x, index) => (
                <mesh key={`pipe-${x}`} position={[x, 2.45 - (index * 0.34), -33]}>
                    <boxGeometry args={[0.08, 0.08, 116]} />
                    <Material value={index === 0 ? materials.ink : materials.gray} />
                </mesh>
            ))}

            <PlatformProps materials={materials} />
            <StationFixtures materials={materials} />
        </group>
    );
};

const StationPendantLamp = ({ materials, position, intensity }) => (
    <group position={position}>
        <mesh position={[0, 1, 0]}>
            <cylinderGeometry args={[0.025, 0.025, 2, 6]} />
            <Material value={materials.ink} />
        </mesh>
        <mesh position={[0, 0.08, 0]}>
            <cylinderGeometry args={[0.07, 0.07, 0.16, 10]} />
            <Material value={materials.ink} />
        </mesh>
        <mesh>
            <cylinderGeometry args={[0.18, 0.42, 0.2, 18, 1, true]} />
            <Material value={materials.paper} />
            <Edges color={INK_BLACK} threshold={12} />
        </mesh>
        <mesh position={[0, -0.19, 0]}>
            <sphereGeometry args={[0.09, 16, 12]} />
            <Material value={materials.paper} />
            <Edges color={INK_GRAY} threshold={12} />
        </mesh>
        <pointLight
            position={[0, -0.25, 0]}
            color="#ffffff"
            intensity={intensity}
            distance={10}
            decay={2}
        />
    </group>
);

const LineArtVault = ({ materials }) => {
    const archesRef = useRef();
    const supportsRef = useRef();
    const glassRef = useRef();
    const archCurve = useMemo(() => new THREE.CatmullRomCurve3([
        new THREE.Vector3(-9.8, FLOOR_Y, 0),
        new THREE.Vector3(-9.1, 2.55, 0),
        new THREE.Vector3(-6.5, 4.95, 0),
        new THREE.Vector3(-1.1, 6.08, 0),
        new THREE.Vector3(4.2, 5.02, 0),
        new THREE.Vector3(7.5, 2.45, 0),
        new THREE.Vector3(7.9, FLOOR_Y, 0)
    ]), []);
    const archTransforms = useMemo(() => ARCH_Z.map((z) => ({ position: [0, 0, z] })), []);
    const supportTransforms = useMemo(() => ARCH_Z.flatMap((z) => ([
        { position: [-9.65, 0.5, z] },
        { position: [7.7, 0.5, z] }
    ])), []);
    const glassTransforms = useMemo(() => ARCH_Z.slice(0, -1).flatMap((z, index) => ([
        { position: [-4.2, 5.25, z - 4.7], rotation: [0.1, 0, index % 2 ? 0.02 : -0.03] },
        { position: [-0.6, 5.72, z - 4.7], rotation: [-0.03, 0, index % 3 ? 0 : 0.04] },
        { position: [2.8, 5.2, z - 4.7], rotation: [-0.1, 0, 0.02] }
    ])), []);

    useEffect(() => {
        applyInstanceTransforms(archesRef.current, archTransforms);
        applyInstanceTransforms(supportsRef.current, supportTransforms);
        applyInstanceTransforms(glassRef.current, glassTransforms);
    }, [archTransforms, glassTransforms, supportTransforms]);

    return (
        <group>
            <instancedMesh ref={archesRef} args={[undefined, undefined, archTransforms.length]}>
                <tubeGeometry args={[archCurve, 42, 0.055, 5, false]} />
                <Material value={materials.ink} />
            </instancedMesh>
            <instancedMesh ref={supportsRef} args={[undefined, undefined, supportTransforms.length]}>
                <boxGeometry args={[0.1, 4.4, 0.1]} />
                <Material value={materials.ink} />
            </instancedMesh>
            <instancedMesh ref={glassRef} args={[undefined, undefined, glassTransforms.length]}>
                <boxGeometry args={[3.1, 0.035, 9.2]} />
                <Material value={materials.glass} />
            </instancedMesh>

            {[-7.6, -5.4, -3.2, -1, 1.2, 3.4, 5.6].map((x, index) => (
                <mesh key={`roof-line-${x}`} position={[x, 4.85 + (Math.cos((x + 1) * 0.27) * 0.85), -35]}>
                    <boxGeometry args={[0.025, 0.025, 116]} />
                    <Material value={index % 2 ? materials.gray : materials.ink} />
                </mesh>
            ))}

            {LAMP_Z.map((z, index) => (
                <StationPendantLamp
                    key={`lamp-${z}`}
                    materials={materials}
                    position={[-2.5, 3.55, z]}
                    intensity={index < 3 ? 2.8 : 1.6}
                />
            ))}
        </group>
    );
};

const LineArtCarriageInterior = ({ materials }) => {

    return (
        <group>
        <LineArtCarriageFloor
            materials={materials}
            centerX={TRAIN_CENTER_X}
            centerZ={TRAIN_CENTER_Z}
            length={TRAIN_LENGTH}
            floorCenterY={TRAIN_CARRIAGE_FLOOR_Y}
        />
        <OutlinedBox
            args={[6.5, 0.18, TRAIN_LENGTH]}
            position={[TRAIN_CENTER_X, 1.5, TRAIN_CENTER_Z]}
            material={materials.paper}
            edgeColor={INK_GRAY}
        />
        <OutlinedBox
            args={[0.16, 3.1, TRAIN_LENGTH]}
            position={[7.22, -0.02, TRAIN_CENTER_Z]}
            material={materials.paper}
            edgeColor={INK_GRAY}
        />

        {[-3, -10, -17, -24, -31, -38, -45, -52, -59].map((z) => (
            <group key={`interior-rib-${z}`}>
                <mesh position={[0.95, -0.02, z]}>
                    <boxGeometry args={[0.055, 2.9, 0.07]} />
                    <Material value={materials.ink} />
                </mesh>
                <mesh position={[7.05, -0.02, z]}>
                    <boxGeometry args={[0.055, 2.9, 0.07]} />
                    <Material value={materials.ink} />
                </mesh>
                <mesh position={[4, 1.37, z]}>
                    <boxGeometry args={[6.15, 0.055, 0.07]} />
                    <Material value={materials.ink} />
                </mesh>
                <OutlinedBox
                    args={[1.4, 0.06, 0.42]}
                    position={[4, 1.29, z - 0.1]}
                    material={materials.paper}
                    edgeColor={INK_GRAY}
                />
            </group>
        ))}

        {[-7, -15, -23, -31, -39, -47, -55].flatMap((z) => (
            [
                <group key={`interior-window-right-${z}`} position={[7.1, 0.3, z]} rotation={[0, -Math.PI / 2, 0]}>
                    <OutlinedBox args={[2.5, 1.05, 0.08]} material={materials.glass} />
                    <mesh position={[0, 0, 0.05]}>
                        <planeGeometry args={[2.24, 0.8]} />
                        <Material value={materials.hatch} />
                    </mesh>
                </group>,
                <group key={`interior-window-left-${z}`} position={[0.9, 0.3, z]} rotation={[0, Math.PI / 2, 0]}>
                    <OutlinedBox args={[2.5, 1.05, 0.08]} material={materials.glass} />
                    <mesh position={[0, 0, 0.05]}>
                        <planeGeometry args={[2.24, 0.8]} />
                        <Material value={materials.hatch} />
                    </mesh>
                </group>
            ]
        ))}

        {[-8, -18, -28, -38, -48].flatMap((z) => (
            [1.35, 6.65].flatMap((x) => {
                const inward = x < TRAIN_CENTER_X ? 1 : -1;
                return [
                    <OutlinedBox
                        key={`seat-base-${x}-${z}`}
                        args={[0.82, 0.38, 4.8]}
                        position={[x, -1.1, z]}
                        material={materials.shade}
                        edgeColor={INK_GRAY}
                    />,
                    <OutlinedBox
                        key={`seat-back-${x}-${z}`}
                        args={[0.16, 0.84, 4.8]}
                        position={[x - (inward * 0.35), -0.63, z]}
                        material={materials.paper}
                        edgeColor={INK_GRAY}
                    />
                ];
            })
        ))}

        {[1.28, 6.72].map((x) => (
            <group key={`rack-${x}`}>
                <mesh position={[x, 0.98, -30]}>
                    <boxGeometry args={[0.06, 0.06, 69]} />
                    <Material value={materials.ink} />
                </mesh>
                <mesh position={[x + (x < TRAIN_CENTER_X ? 0.55 : -0.55), 1.02, -30]}>
                    <boxGeometry args={[0.045, 0.045, 69]} />
                    <Material value={materials.gray} />
                </mesh>
                {[-4, -11, -18, -25, -32, -39, -46, -53, -60].map((z) => (
                    <mesh key={`rack-cross-${x}-${z}`} position={[(x + (x < TRAIN_CENTER_X ? 0.28 : -0.28)), 1, z]}>
                        <boxGeometry args={[0.58, 0.035, 0.04]} />
                        <Material value={materials.ink} />
                    </mesh>
                ))}
            </group>
        ))}

        <mesh position={[4, 1.1, -29]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.018, 0.018, 67, 8]} />
            <Material value={materials.gray} />
        </mesh>

        {[-7, -14, -21, -28, -35, -42, -49].map((z) => (
            <group key={`strap-${z}`} position={[4, 0.82, z]}>
                <mesh position={[0, 0.22, 0]}>
                    <boxGeometry args={[0.025, 0.42, 0.025]} />
                    <Material value={materials.ink} />
                </mesh>
                <mesh rotation={[Math.PI / 2, 0, 0]}>
                    <torusGeometry args={[0.14, 0.025, 6, 18]} />
                    <Material value={materials.paper} />
                </mesh>
            </group>
        ))}

        <group position={[4, 0, -61.8]}>
            <OutlinedBox args={[5.9, 2.85, 0.1]} material={materials.paper} />
            <OutlinedBox args={[1.65, 2.38, 0.08]} position={[0, -0.12, 0.08]} material={materials.paper} />
            <OutlinedBox args={[1.08, 0.84, 0.04]} position={[0, 0.32, 0.14]} material={materials.glass} edgeColor={INK_GRAY} />
            <mesh position={[0, -0.43, 0.14]}>
                <planeGeometry args={[0.76, 0.34]} />
                <Material value={materials.hatch} />
            </mesh>
        </group>
        <pointLight position={[4, 0.8, -2]} color="#ffffff" intensity={5.5} distance={18} decay={2} />
        <pointLight position={[4, 0.8, -22]} color="#ffffff" intensity={3.5} distance={18} decay={2} />
        </group>
    );
};

const LineArtSideEntryVestibule = ({ materials }) => (
    <group>
        <OutlinedBox
            args={[2.65, 0.08, 3.12]}
            position={[1.98, 1.3, SIDE_DOOR_Z]}
            material={materials.paper}
            edgeColor={INK_GRAY}
        />

        {[SIDE_DOOR_MIN_Z + 0.08, SIDE_DOOR_MAX_Z - 0.08].map((z) => (
            <group key={`side-vestibule-frame-${z}`}>
                <mesh position={[1.98, 1.25, z]}>
                    <boxGeometry args={[2.6, 0.06, 0.06]} />
                    <Material value={materials.ink} />
                </mesh>
                <mesh position={[3.24, -0.22, z]}>
                    <boxGeometry args={[0.055, 2.9, 0.06]} />
                    <Material value={materials.ink} />
                </mesh>
            </group>
        ))}

        {[2.2, SIDE_DOOR_Z, 4.8].map((z) => (
            <mesh
                key={`side-threshold-line-${z}`}
                position={[1.98, TRAIN_CARRIAGE_FLOOR_Y + 0.1, z]}
            >
                <boxGeometry args={[2.45, 0.025, 0.025]} />
                <Material value={materials.gray} />
            </mesh>
        ))}

        <group position={[2.2, 1.2, SIDE_DOOR_Z]}>
            <OutlinedBox
                args={[1.25, 0.05, 0.44]}
                material={materials.paper}
                edgeColor={INK_GRAY}
            />
            <pointLight position={[0, -0.35, 0]} color="#ffffff" intensity={5.4} distance={9} decay={2} />
        </group>
        <group position={[TRAIN_CENTER_X, 0, 1.15]}>
            <mesh position={[-2.95, -0.02, 0]}>
                <boxGeometry args={[0.055, 2.75, 0.06]} />
                <Material value={materials.ink} />
            </mesh>
            <mesh position={[2.95, -0.02, 0]}>
                <boxGeometry args={[0.055, 2.75, 0.06]} />
                <Material value={materials.ink} />
            </mesh>
            <mesh position={[0, 1.32, 0]}>
                <boxGeometry args={[5.95, 0.055, 0.06]} />
                <Material value={materials.ink} />
            </mesh>
            <OutlinedBox
                args={[1.35, 0.06, 0.42]}
                position={[0, 1.25, -0.08]}
                material={materials.paper}
                edgeColor={INK_GRAY}
            />
        </group>
        <group position={[7.08, 0.16, SIDE_DOOR_Z]} rotation={[0, -Math.PI / 2, 0]}>
            <OutlinedBox args={[2.45, 1.15, 0.06]} material={materials.paper} edgeColor={INK_GRAY} />
            <mesh position={[0, 0, 0.04]}>
                <planeGeometry args={[2.15, 0.84]} />
                <Material value={materials.hatch} />
            </mesh>
        </group>
        <pointLight position={[3.6, 0.35, 2.2]} color="#ffffff" intensity={4.2} distance={12} decay={2} />
    </group>
);

const LineArtSideDoorShell = ({ materials }) => (
    <group>
        <OutlinedBox
            args={[0.16, 3.12, SIDE_FRONT_LENGTH]}
            position={[TRAIN_SIDE_X, -0.02, SIDE_FRONT_CENTER_Z]}
            material={materials.paper}
        />
        <OutlinedBox
            args={[0.16, 3.12, SIDE_REAR_LENGTH]}
            position={[TRAIN_SIDE_X, -0.02, SIDE_REAR_CENTER_Z]}
            material={materials.paper}
        />
        <OutlinedBox
            args={[0.16, 0.32, SIDE_DOOR_WIDTH]}
            position={[TRAIN_SIDE_X, 1.39, SIDE_DOOR_Z]}
            material={materials.paper}
        />
        <OutlinedBox
            args={[0.2, 0.2, SIDE_DOOR_WIDTH]}
            position={[TRAIN_SIDE_X, -1.46, SIDE_DOOR_Z]}
            material={materials.shade}
        />

        {[SIDE_DOOR_MIN_Z - 0.04, SIDE_DOOR_MAX_Z + 0.04].map((z) => (
            <mesh key={`side-door-jamb-${z}`} position={[TRAIN_SIDE_X - 0.1, -0.08, z]}>
                <boxGeometry args={[0.22, 2.86, 0.08]} />
                <Material value={materials.ink} />
            </mesh>
        ))}
        <mesh position={[TRAIN_SIDE_X - 0.1, 1.34, SIDE_DOOR_Z]}>
            <boxGeometry args={[0.22, 0.08, SIDE_DOOR_WIDTH + 0.12]} />
            <Material value={materials.ink} />
        </mesh>

        {[0.98, -1.02].flatMap((y) => ([
            <mesh key={`side-line-front-${y}`} position={[TRAIN_SIDE_X - 0.12, y, SIDE_FRONT_CENTER_Z]}>
                <boxGeometry args={[0.035, 0.035, SIDE_FRONT_LENGTH]} />
                <Material value={materials.ink} />
            </mesh>,
            <mesh key={`side-line-rear-${y}`} position={[TRAIN_SIDE_X - 0.12, y, SIDE_REAR_CENTER_Z]}>
                <boxGeometry args={[0.035, 0.035, SIDE_REAR_LENGTH]} />
                <Material value={materials.ink} />
            </mesh>
        ]))}
    </group>
);

const LineArtTrainDoor = ({ materials, progress = 0, progressRef }) => {
    const forwardPanelRef = useRef();
    const rearPanelRef = useRef();
    const doorLightRef = useRef();
    const currentOpenRef = useRef(0);

    useFrame((_, delta) => {
        const targetOpen = getLineArtDoorOpen(progressRef?.current ?? progress);
        currentOpenRef.current = THREE.MathUtils.damp(
            currentOpenRef.current,
            targetOpen,
            5,
            delta
        );
        const offset = 0.72 + (currentOpenRef.current * 1.12);
        if (forwardPanelRef.current) forwardPanelRef.current.position.z = offset;
        if (rearPanelRef.current) rearPanelRef.current.position.z = -offset;
        if (doorLightRef.current) {
            doorLightRef.current.intensity = 3 + (5 * currentOpenRef.current);
        }
    });

    return (
        <group position={[TRAIN_SIDE_X - 0.13, -0.08, SIDE_DOOR_Z]}>
            {[-1, 1].map((direction) => (
                <group
                    key={`side-door-panel-${direction}`}
                    ref={direction < 0 ? rearPanelRef : forwardPanelRef}
                    position={[0, 0, direction * 0.72]}
                >
                    <OutlinedBox
                        args={[0.1, 2.68, 1.42]}
                        material={materials.paper}
                        edgeColor={INK_BLACK}
                        edgeOpacity={1}
                    />
                    <OutlinedBox
                        args={[0.04, 1.02, 0.78]}
                        position={[-0.07, 0.42, 0]}
                        material={materials.glass}
                        edgeColor={INK_GRAY}
                    />
                </group>
            ))}
            <pointLight
                ref={doorLightRef}
                position={[1.7, 0.28, 0]}
                color="#ffffff"
                intensity={3}
                distance={10}
                decay={2}
            />
        </group>
    );
};

const LineArtTrainHeadlight = ({ materials, position }) => (
    <group position={position}>
        <mesh position={[0, 0, 0.14]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.25, 0.25, 0.12, 24]} />
            <Material value={materials.shade} />
            <Edges color={INK_BLACK} threshold={10} />
        </mesh>
        <mesh position={[0, 0, 0.23]} scale={[1, 1, 0.58]}>
            <sphereGeometry args={[0.2, 24, 16]} />
            <Material value={materials.paper} />
            <Edges color={INK_BLACK} threshold={12} />
        </mesh>
        <mesh position={[0, 0, 0.2]}>
            <torusGeometry args={[0.205, 0.025, 8, 28]} />
            <Material value={materials.ink} />
        </mesh>
    </group>
);

const LineArtTrainRoof = ({ materials }) => (
    <group>
        <group name="train-roof-sill">
            <OutlinedBox
                args={[6.54, 0.18, TRAIN_LENGTH]}
                position={[TRAIN_CENTER_X, 1.46, TRAIN_CENTER_Z]}
                material={materials.paper}
                edgeColor={INK_GRAY}
            />
        </group>
        <mesh
            position={[TRAIN_CENTER_X, 1.46, TRAIN_CENTER_Z]}
            rotation={[Math.PI / 2, 0, 0]}
            scale={[1, 1, 0.28]}
        >
            <cylinderGeometry args={[3.27, 3.27, TRAIN_LENGTH, 32, 1, false, Math.PI / 2, Math.PI]} />
            <Material value={materials.paper} />
            <Edges color={INK_BLACK} threshold={8} />
        </mesh>
    </group>
);

const LineArtTrainUnderframe = ({ materials }) => (
    <group>
        <group name="train-side-sill">
            <OutlinedBox
                args={[0.2, 0.24, TRAIN_LENGTH]}
                position={[TRAIN_SIDE_X - 0.26, -1.2, TRAIN_CENTER_Z]}
                material={materials.shade}
                edgeColor={INK_BLACK}
            />
        </group>
        {TRAIN_WHEEL_Z.map((z) => (
            <group key={`train-wheel-skirt-${z}`} name={`train-wheel-skirt-${z}`}>
                <OutlinedBox
                    args={[0.2, 0.34, 1.28]}
                    position={[TRAIN_SIDE_X - 0.27, -1.45, z]}
                    material={materials.shade}
                    edgeColor={INK_BLACK}
                />
            </group>
        ))}
    </group>
);

const LineArtTrainEnd = ({ materials }) => (
    <group position={[TRAIN_CENTER_X, 0, TRAIN_START_Z + 0.12]}>
        <OutlinedBox args={[6.58, 3.18, 0.16]} material={materials.paper} />
        <OutlinedBox
            args={[1.72, 2.68, 0.08]}
            position={[0, -0.08, 0.13]}
            material={materials.paper}
            edgeColor={INK_BLACK}
        />
        <OutlinedBox
            args={[1.14, 0.92, 0.04]}
            position={[0, 0.38, 0.19]}
            material={materials.glass}
            edgeColor={INK_GRAY}
        />
        {[-2.12, 2.12].map((x) => (
            <OutlinedBox
                key={`end-window-${x}`}
                args={[1.45, 1.04, 0.05]}
                position={[x, 0.42, 0.12]}
                material={materials.glass}
            />
        ))}
        {[-2.62, 2.62].map((x) => (
            <LineArtTrainHeadlight
                key={`end-light-${x}`}
                materials={materials}
                position={[x, -0.82, 0.12]}
            />
        ))}
        <OutlinedBox args={[5.75, 0.22, 0.14]} position={[0, -1.3, 0.18]} material={materials.shade} />
    </group>
);

const LineArtTrain = ({ materials, progress = 0, progressRef }) => (
    <group>
        <LineArtCarriageInterior materials={materials} />
        <LineArtSideEntryVestibule materials={materials} />
        <LineArtTrainRoof materials={materials} />
        <group name="train-underfloor-base">
            <OutlinedBox
                args={[6.65, 0.26, TRAIN_LENGTH]}
                position={[TRAIN_CENTER_X, -1.84, TRAIN_CENTER_Z]}
                material={materials.shade}
            />
        </group>
        <LineArtTrainUnderframe materials={materials} />

        <LineArtSideDoorShell materials={materials} />

        {WINDOW_Z.map((z) => (
            <group key={`train-window-${z}`} position={[TRAIN_SIDE_X - 0.1, 0.38, z]} rotation={[0, -Math.PI / 2, 0]}>
                <OutlinedBox args={[2.65, 1.06, 0.06]} material={materials.glass} edgeColor={INK_BLACK} />
                <mesh position={[0, 0, 0.04]}>
                    <planeGeometry args={[2.35, 0.78]} />
                    <Material value={materials.hatch} />
                </mesh>
            </group>
        ))}

        <LineArtTrainEnd materials={materials} />
        <LineArtTrainDoor
            materials={materials}
            progress={progress}
            progressRef={progressRef}
        />

        {TRAIN_WHEEL_Z.map((z) => (
            <group key={`wheel-${z}`} position={[TRAIN_SIDE_X - 0.17, TRAIN_WHEEL_Y, z]} rotation={[0, 0, Math.PI / 2]}>
                <mesh>
                    <cylinderGeometry args={[TRAIN_WHEEL_RADIUS, TRAIN_WHEEL_RADIUS, 0.12, 24]} />
                    <Material value={materials.paper} />
                    <Edges color={INK_BLACK} threshold={10} />
                </mesh>
                <mesh position={[0, 0.08, 0]}>
                    <cylinderGeometry args={[0.1, 0.1, 0.14, 16]} />
                    <Material value={materials.ink} />
                </mesh>
            </group>
        ))}

        <mesh position={[TRAIN_SIDE_X - 0.18, -0.62, -1.4]} rotation={[0, -Math.PI / 2, 0]}>
            <planeGeometry args={[2.05, 0.76]} />
            <meshBasicMaterial map={materials.trainLabelTexture} toneMapped={false} />
        </mesh>
    </group>
);

const LineArtCameraFlow = ({
    progress = 0,
    progressRef,
    active = true,
    onComplete,
    onPhaseChange
}) => {
    const { camera } = useThree();
    const currentRef = useRef(0);
    const positionRef = useRef(new THREE.Vector3());
    const lookRef = useRef(new THREE.Vector3());
    const poseRef = useRef(getLineArtCameraPose(0));
    const completionSentRef = useRef(false);
    const phaseRef = useRef(null);
    const pointerEnabledRef = useRef(false);
    const pointerTargetRef = useRef(new THREE.Vector2());
    const pointerCurrentRef = useRef(new THREE.Vector2());
    const forwardRef = useRef(new THREE.Vector3());
    const rightRef = useRef(new THREE.Vector3());
    const upRef = useRef(new THREE.Vector3());
    const yawQuaternionRef = useRef(new THREE.Quaternion());
    const pitchQuaternionRef = useRef(new THREE.Quaternion());

    useEffect(() => {
        if (typeof window === 'undefined') return undefined;

        const hasFinePointer = window.matchMedia('(pointer: fine)').matches;
        const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        pointerEnabledRef.current = hasFinePointer && !prefersReducedMotion;

        const resetPointer = () => {
            pointerTargetRef.current.set(0, 0);
        };
        const handlePointerMove = (event) => {
            if (!pointerEnabledRef.current || event.pointerType === 'touch') return;
            getLineArtPointerTarget(
                event.clientX,
                event.clientY,
                window.innerWidth,
                window.innerHeight,
                pointerTargetRef.current
            );
        };

        window.addEventListener('pointermove', handlePointerMove, { passive: true });
        document.documentElement.addEventListener('pointerleave', resetPointer);
        window.addEventListener('blur', resetPointer);

        return () => {
            pointerEnabledRef.current = false;
            window.removeEventListener('pointermove', handlePointerMove);
            document.documentElement.removeEventListener('pointerleave', resetPointer);
            window.removeEventListener('blur', resetPointer);
        };
    }, []);

    useFrame((state, delta) => {
        if (!active) return;

        const targetProgress = progressRef?.current ?? progress;
        if (targetProgress <= 0) completionSentRef.current = false;
        const isBoarding = currentRef.current >= 0.42 && currentRef.current <= 0.94;
        currentRef.current = THREE.MathUtils.damp(
            currentRef.current,
            targetProgress,
            isBoarding
                ? STATION_ENTRY_MOTION.BOARDING_DAMPING
                : STATION_ENTRY_MOTION.IDLE_DAMPING,
            delta
        );
        const value = currentRef.current;
        const pose = getLineArtCameraPose(value, poseRef.current);
        positionRef.current.fromArray(pose.position);
        lookRef.current.fromArray(pose.lookAt);

        const pointerTarget = pointerTargetRef.current;
        const pointerCurrent = pointerCurrentRef.current;
        const targetX = pointerEnabledRef.current ? pointerTarget.x : 0;
        const targetY = pointerEnabledRef.current ? pointerTarget.y : 0;
        pointerCurrent.x = THREE.MathUtils.damp(
            pointerCurrent.x,
            targetX,
            STATION_ENTRY_PARALLAX.DAMPING,
            delta
        );
        pointerCurrent.y = THREE.MathUtils.damp(
            pointerCurrent.y,
            targetY,
            STATION_ENTRY_PARALLAX.DAMPING,
            delta
        );

        const parallaxWeight = getLineArtParallaxWeight(value);
        if (parallaxWeight > 0.0001) {
            const forward = forwardRef.current.subVectors(lookRef.current, positionRef.current);
            const lookDistance = forward.length();
            forward.normalize();

            const right = rightRef.current.crossVectors(forward, camera.up).normalize();
            const up = upRef.current.crossVectors(right, forward).normalize();
            positionRef.current.addScaledVector(
                right,
                pointerCurrent.x * STATION_ENTRY_PARALLAX.POSITION_X * parallaxWeight
            );
            positionRef.current.addScaledVector(
                up,
                pointerCurrent.y * STATION_ENTRY_PARALLAX.POSITION_Y * parallaxWeight
            );

            yawQuaternionRef.current.setFromAxisAngle(
                up,
                -pointerCurrent.x
                    * THREE.MathUtils.degToRad(STATION_ENTRY_PARALLAX.HORIZONTAL_DEGREES)
                    * parallaxWeight
            );
            pitchQuaternionRef.current.setFromAxisAngle(
                right,
                pointerCurrent.y
                    * THREE.MathUtils.degToRad(STATION_ENTRY_PARALLAX.VERTICAL_DEGREES)
                    * parallaxWeight
            );
            forward
                .applyQuaternion(yawQuaternionRef.current)
                .applyQuaternion(pitchQuaternionRef.current)
                .normalize();
            lookRef.current
                .copy(positionRef.current)
                .addScaledVector(forward, lookDistance);
        }

        if (value < 0.12) {
            positionRef.current.y += Math.sin(state.clock.elapsedTime * 0.34) * 0.006;
        }

        camera.position.copy(positionRef.current);
        camera.lookAt(lookRef.current);

        const scenePhase = getLineArtPhase(value);
        if (scenePhase !== phaseRef.current) {
            phaseRef.current = scenePhase;
            onPhaseChange?.(scenePhase);
        }

        if (
            targetProgress >= 1
            && value >= STATION_ENTRY_MOTION.COMPLETION_THRESHOLD
            && !completionSentRef.current
        ) {
            completionSentRef.current = true;
            onComplete?.();
        }
    });

    return null;
};

const LineArtStationScene = ({
    progress = 0,
    progressRef,
    cameraActive = true,
    onJourneyComplete,
    onPhaseChange
}) => {
    const materials = useMemo(() => createLineArtMaterials(), []);
    const { camera } = useThree();

    useEffect(() => () => disposeLineArtMaterials(materials), [materials]);

    useEffect(() => {
        const previousFocalLength = camera.getFocalLength();
        const targetFocalLength = (
            (0.5 * camera.getFilmHeight())
            / Math.tan(THREE.MathUtils.degToRad(STATION_ENTRY_MOTION.CAMERA_FOV * 0.5))
        );
        camera.setFocalLength(targetFocalLength);

        return () => {
            camera.setFocalLength(previousFocalLength);
        };
    }, [camera]);

    return (
        <>
            <color attach="background" args={[PAPER_WHITE]} />
            <fog attach="fog" args={[PAPER_WHITE, 36, 105]} />

            <ambientLight intensity={2.35} color="#ffffff" />
            <hemisphereLight color="#ffffff" groundColor="#b7b7b2" intensity={1.55} />
            <directionalLight position={[-5, 9, 12]} color="#ffffff" intensity={2.15} />

            <LineArtCameraFlow
                progress={progress}
                progressRef={progressRef}
                active={cameraActive}
                onComplete={onJourneyComplete}
                onPhaseChange={onPhaseChange}
            />
            <LineArtPlatform materials={materials} />
            <LineArtVault materials={materials} />
            <LineArtTrain
                materials={materials}
                progress={progress}
                progressRef={progressRef}
            />

            <mesh position={[-1, 0.5, -90]}>
                <planeGeometry args={[18, 12]} />
                <meshBasicMaterial color="#ffffff" toneMapped={false} />
            </mesh>
            <pointLight position={[-1, 0.4, -82]} color="#ffffff" intensity={8} distance={28} decay={2} />
        </>
    );
};

export default LineArtStationScene;
