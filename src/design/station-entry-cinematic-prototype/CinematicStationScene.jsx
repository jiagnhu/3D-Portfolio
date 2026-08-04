import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { Bloom, EffectComposer } from '@react-three/postprocessing';
import * as THREE from 'three';

import {
    createStationMaterials,
    disposeStationMaterials
} from './proceduralMaterials';

const FLOOR_Y = -1.75;
const TRAIN_CENTER_X = 4;
const TRAIN_SIDE_X = 0.7;
const TRAIN_START_Z = 8;
const TRAIN_END_Z = -70;
const TRAIN_CENTER_Z = (TRAIN_START_Z + TRAIN_END_Z) / 2;
const TRAIN_LENGTH = TRAIN_START_Z - TRAIN_END_Z;
const DOOR_Z = 3.5;

const ARCH_POSITIONS = [10, -2, -14, -26, -38, -50, -62, -74];
const LAMP_POSITIONS = [5, -7, -19, -31, -43, -55, -67];
const WINDOW_POSITIONS = [-7, -15, -23, -31, -39, -47, -55, -63];

const Material = ({ value }) => <primitive object={value} attach="material" />;

const applyInstanceTransforms = (mesh, transforms) => {
    if (!mesh) return;
    const matrix = new THREE.Matrix4();
    const position = new THREE.Vector3();
    const quaternion = new THREE.Quaternion();
    const scale = new THREE.Vector3();
    const euler = new THREE.Euler();

    transforms.forEach((transform, index) => {
        position.fromArray(transform.position ?? [0, 0, 0]);
        euler.fromArray(transform.rotation ?? [0, 0, 0]);
        quaternion.setFromEuler(euler);
        scale.fromArray(transform.scale ?? [1, 1, 1]);
        matrix.compose(position, quaternion, scale);
        mesh.setMatrixAt(index, matrix);
    });
    mesh.instanceMatrix.needsUpdate = true;
};

const CameraRig = ({ active, boarding, onComplete }) => {
    const { camera } = useThree();
    const progressRef = useRef(0);
    const completionSentRef = useRef(false);
    const positionRef = useRef(new THREE.Vector3());
    const lookAtRef = useRef(new THREE.Vector3());
    const cameraPath = useMemo(() => new THREE.CatmullRomCurve3([
        new THREE.Vector3(-6.8, -0.15, 17),
        new THREE.Vector3(-4.7, -0.12, 10),
        new THREE.Vector3(-1.25, 0.02, DOOR_Z),
        new THREE.Vector3(1.5, 0.12, DOOR_Z),
        new THREE.Vector3(TRAIN_CENTER_X, 0.18, 1.4)
    ]), []);
    const lookPath = useMemo(() => new THREE.CatmullRomCurve3([
        new THREE.Vector3(-0.8, 0.1, -42),
        new THREE.Vector3(TRAIN_SIDE_X, 0.05, DOOR_Z),
        new THREE.Vector3(TRAIN_CENTER_X, 0.1, -18)
    ]), []);

    useEffect(() => {
        if (!boarding) {
            progressRef.current = 0;
            completionSentRef.current = false;
        }
    }, [boarding]);

    useFrame((state, delta) => {
        if (!active) return;

        progressRef.current = THREE.MathUtils.damp(
            progressRef.current,
            boarding ? 1 : 0,
            boarding ? 1.45 : 3,
            delta
        );

        const rawProgress = progressRef.current;
        const easedProgress = rawProgress * rawProgress * (3 - (2 * rawProgress));
        cameraPath.getPointAt(easedProgress, positionRef.current);
        lookPath.getPointAt(Math.min(1, easedProgress * 1.08), lookAtRef.current);

        if (!boarding) {
            positionRef.current.y += Math.sin(state.clock.elapsedTime * 0.38) * 0.012;
            positionRef.current.x += Math.sin(state.clock.elapsedTime * 0.21) * 0.008;
        }

        camera.position.copy(positionRef.current);
        camera.lookAt(lookAtRef.current);

        if (boarding && rawProgress > 0.985 && !completionSentRef.current) {
            completionSentRef.current = true;
            onComplete?.();
        }
    });

    return null;
};

const BrickWall = ({ materials }) => (
    <group>
        <mesh position={[-10.35, 0.45, -33]} receiveShadow>
            <boxGeometry args={[0.5, 4.5, 102]} />
            <Material value={materials.brick} />
        </mesh>

        {[-10.05, -9.96].map((x, pipeIndex) => {
            const curve = new THREE.CatmullRomCurve3([
                new THREE.Vector3(x, 2.05 - (pipeIndex * 0.3), 10),
                new THREE.Vector3(x, 2.05 - (pipeIndex * 0.3), -25),
                new THREE.Vector3(x + 0.08, 1.75 - (pipeIndex * 0.3), -48),
                new THREE.Vector3(x, 1.75 - (pipeIndex * 0.3), -76)
            ]);
            return (
                <mesh key={`wall-pipe-${x}`} castShadow>
                    <tubeGeometry args={[curve, 40, pipeIndex === 0 ? 0.09 : 0.065, 8, false]} />
                    <Material value={pipeIndex === 0 ? materials.oxidizedCopper : materials.rustyMetal} />
                </mesh>
            );
        })}

        {[-7, -26, -46].map((z, index) => (
            <mesh key={`wall-poster-${z}`} position={[-10.07, 0.45 + ((index % 2) * 0.35), z]} rotation={[0, Math.PI / 2, 0]}>
                <planeGeometry args={[1.5, 2.1]} />
                <meshStandardMaterial
                    map={materials.posterMap}
                    color={index === 1 ? '#74604b' : '#9a815f'}
                    roughness={0.88}
                    transparent
                    opacity={0.82}
                    side={THREE.DoubleSide}
                />
            </mesh>
        ))}
    </group>
);

const VaultStructure = ({ materials }) => {
    const archesRef = useRef();
    const glassRef = useRef();
    const supportsRef = useRef();
    const archCurve = useMemo(() => new THREE.CatmullRomCurve3([
        new THREE.Vector3(-10, FLOOR_Y, 0),
        new THREE.Vector3(-9.2, 2.4, 0),
        new THREE.Vector3(-5.7, 5.45, 0),
        new THREE.Vector3(-1, 6.15, 0),
        new THREE.Vector3(3.8, 5.3, 0),
        new THREE.Vector3(7.4, 2.3, 0),
        new THREE.Vector3(8, FLOOR_Y, 0)
    ]), []);
    const archTransforms = useMemo(() => ARCH_POSITIONS.map((z) => ({ position: [0, 0, z] })), []);
    const supportTransforms = useMemo(() => ARCH_POSITIONS.flatMap((z) => ([
        { position: [-9.75, 0.35, z], scale: [1, 1, 1] },
        { position: [7.75, 0.35, z], scale: [1, 1, 1] }
    ])), []);
    const glassTransforms = useMemo(() => ARCH_POSITIONS.slice(0, -1).flatMap((z, index) => ([
        {
            position: [-3.6, 5.48 - ((index % 2) * 0.08), z - 5.7],
            rotation: [0.07, 0, index % 3 === 0 ? 0.08 : 0],
            scale: [1, 1, index % 3 === 0 ? 0.72 : 1]
        },
        {
            position: [0.1, 5.78, z - 5.7],
            rotation: [-0.04, 0, -0.03],
            scale: [index % 4 === 0 ? 0.58 : 1, 1, 1]
        }
    ])), []);

    useEffect(() => {
        applyInstanceTransforms(archesRef.current, archTransforms);
        applyInstanceTransforms(supportsRef.current, supportTransforms);
        applyInstanceTransforms(glassRef.current, glassTransforms);
    }, [archTransforms, glassTransforms, supportTransforms]);

    return (
        <group>
            <instancedMesh ref={archesRef} args={[undefined, undefined, archTransforms.length]} castShadow>
                <tubeGeometry args={[archCurve, 36, 0.17, 7, false]} />
                <Material value={materials.blackSteel} />
            </instancedMesh>

            <instancedMesh ref={supportsRef} args={[undefined, undefined, supportTransforms.length]} castShadow>
                <boxGeometry args={[0.32, 4.2, 0.32]} />
                <Material value={materials.rustyMetal} />
            </instancedMesh>

            <instancedMesh ref={glassRef} args={[undefined, undefined, glassTransforms.length]}>
                <boxGeometry args={[3.25, 0.06, 10.5]} />
                <Material value={materials.dirtyGlass} />
            </instancedMesh>

            <mesh position={[-1, 6.02, -34]} receiveShadow>
                <boxGeometry args={[18, 0.12, 96]} />
                <meshStandardMaterial color="#0d1112" roughness={0.94} metalness={0.55} side={THREE.BackSide} />
            </mesh>
        </group>
    );
};

const WetPlatform = ({ materials, quality }) => {
    const puddles = [
        [-5.6, -1.53, 7, 2.9, 7.5],
        [-3.2, -1.525, -8, 2.1, 5],
        [-7.1, -1.52, -23, 3.2, 8],
        [-4.6, -1.515, -43, 2.5, 6.5]
    ];

    return (
        <group>
            <mesh position={[-5, FLOOR_Y - 0.16, -34]} receiveShadow>
                <boxGeometry args={[10.2, 0.34, 102]} />
                <Material value={materials.wetConcrete} />
            </mesh>
            <mesh position={[-0.08, FLOOR_Y + 0.025, -34]} receiveShadow>
                <boxGeometry args={[0.28, 0.07, 102]} />
                <Material value={materials.oxidizedCopper} />
            </mesh>
            <mesh position={[-0.46, FLOOR_Y + 0.018, -34]}>
                <boxGeometry args={[0.42, 0.045, 102]} />
                <meshStandardMaterial color="#7e6337" roughness={0.75} metalness={0.32} />
            </mesh>

            {puddles.map(([x, y, z, width, depth], index) => (
                <mesh
                    key={`puddle-${index}`}
                    position={[x, y, z]}
                    rotation={[-Math.PI / 2, 0, (index - 1.5) * 0.09]}
                    visible={quality.wetReflections}
                >
                    <planeGeometry args={[width, depth]} />
                    <Material value={materials.puddle} />
                </mesh>
            ))}
        </group>
    );
};

const TrackBed = ({ materials }) => {
    const sleepersRef = useRef();
    const sleeperTransforms = useMemo(() => Array.from({ length: 62 }, (_, index) => ({
        position: [4, FLOOR_Y - 0.38, 11 - (index * 1.55)],
        rotation: [0, 0, 0],
        scale: [1, 1, 1]
    })), []);

    useEffect(() => {
        applyInstanceTransforms(sleepersRef.current, sleeperTransforms);
    }, [sleeperTransforms]);

    return (
        <group>
            <mesh position={[4, FLOOR_Y - 0.52, -36]} receiveShadow>
                <boxGeometry args={[7.4, 0.35, 104]} />
                <meshStandardMaterial color="#15191a" roughness={1} metalness={0.08} />
            </mesh>

            <instancedMesh ref={sleepersRef} args={[undefined, undefined, sleeperTransforms.length]} receiveShadow>
                <boxGeometry args={[6.5, 0.16, 0.32]} />
                <Material value={materials.wood} />
            </instancedMesh>

            {[2.35, 5.65].map((x) => (
                <mesh key={`rail-${x}`} position={[x, FLOOR_Y - 0.2, -36]} castShadow>
                    <boxGeometry args={[0.13, 0.16, 104]} />
                    <Material value={materials.blackSteel} />
                </mesh>
            ))}
        </group>
    );
};

const PlatformLights = ({ materials, quality }) => {
    const housingsRef = useRef();
    const lensesRef = useRef();
    const lightRefs = useRef([]);
    const phases = useMemo(() => [0.4, 1.8, 2.7, 4.1], []);
    const transforms = useMemo(() => LAMP_POSITIONS.map((z) => ({
        position: [-2.8, 3.82, z],
        rotation: [Math.PI / 2, 0, 0]
    })), []);

    useEffect(() => {
        applyInstanceTransforms(housingsRef.current, transforms);
        applyInstanceTransforms(lensesRef.current, transforms.map((transform) => ({
            ...transform,
            position: [transform.position[0], transform.position[1] - 0.16, transform.position[2]]
        })));
    }, [transforms]);

    useFrame((state) => {
        lightRefs.current.forEach((light, index) => {
            if (!light) return;
            const phase = phases[index] ?? index;
            const slowPulse = Math.sin((state.clock.elapsedTime * (0.42 + (index * 0.035))) + phase);
            const irregularDip = Math.sin((state.clock.elapsedTime * 0.13) + (phase * 2.3)) > 0.985 ? 0.5 : 1;
            light.intensity = (9.5 + (slowPulse * 0.8)) * irregularDip;
        });
    });

    return (
        <group>
            <instancedMesh ref={housingsRef} args={[undefined, undefined, transforms.length]} castShadow>
                <cylinderGeometry args={[0.36, 0.48, 0.22, 18]} />
                <Material value={materials.rustyMetal} />
            </instancedMesh>
            <instancedMesh ref={lensesRef} args={[undefined, undefined, transforms.length]}>
                <cylinderGeometry args={[0.26, 0.26, 0.04, 18]} />
                <meshStandardMaterial
                    color="#d19a54"
                    emissive="#d19a54"
                    emissiveIntensity={2.2}
                    roughness={0.45}
                />
            </instancedMesh>

            {LAMP_POSITIONS.slice(0, quality.flickerLights).map((z, index) => (
                <pointLight
                    key={`warm-light-${z}`}
                    ref={(node) => { lightRefs.current[index] = node; }}
                    position={[-2.8, 3.35, z]}
                    color="#d29a53"
                    intensity={9.5}
                    distance={15}
                    decay={2}
                />
            ))}
        </group>
    );
};

const TrainDoor = ({ boarding, materials }) => {
    const forwardPanelRef = useRef();
    const rearPanelRef = useRef();
    const openRef = useRef(0.16);

    useFrame((_, delta) => {
        openRef.current = THREE.MathUtils.damp(openRef.current, boarding ? 1 : 0.16, 3.2, delta);
        const panelOffset = 0.62 + (openRef.current * 0.76);
        if (forwardPanelRef.current) forwardPanelRef.current.position.z = panelOffset;
        if (rearPanelRef.current) rearPanelRef.current.position.z = -panelOffset;
    });

    return (
        <group position={[TRAIN_SIDE_X, -0.1, DOOR_Z]}>
            <mesh position={[0.9, -0.08, 0]}>
                <boxGeometry args={[1.7, 3.1, 2.7]} />
                <meshStandardMaterial
                    color="#213237"
                    emissive="#2f6f78"
                    emissiveIntensity={0.72}
                    roughness={0.7}
                    metalness={0.25}
                />
            </mesh>
            <pointLight position={[-0.45, 0.1, 0]} color="#7bd0d3" intensity={18} distance={8} decay={2} />

            <mesh position={[-0.06, 1.55, 0]}>
                <boxGeometry args={[0.22, 0.2, 3.2]} />
                <Material value={materials.rustyMetal} />
            </mesh>
            {[-1.55, 1.55].map((z) => (
                <mesh key={`door-frame-${z}`} position={[-0.06, 0, z]}>
                    <boxGeometry args={[0.22, 3.3, 0.18]} />
                    <Material value={materials.rustyMetal} />
                </mesh>
            ))}

            <mesh ref={forwardPanelRef} position={[-0.17, 0, 0.75]} castShadow>
                <boxGeometry args={[0.15, 2.85, 1.18]} />
                <Material value={materials.trainPaint} />
            </mesh>
            <mesh ref={rearPanelRef} position={[-0.17, 0, -0.75]} castShadow>
                <boxGeometry args={[0.15, 2.85, 1.18]} />
                <Material value={materials.trainPaint} />
            </mesh>

            {[-1.48, 1.48].map((z) => (
                <mesh key={`door-strip-${z}`} position={[-0.28, 0, z]}>
                    <boxGeometry args={[0.04, 1.35, 0.045]} />
                    <meshStandardMaterial
                        color="#7ed7d6"
                        emissive="#66c4c5"
                        emissiveIntensity={2.6}
                    />
                </mesh>
            ))}
        </group>
    );
};

const TrainInterior = ({ materials }) => (
    <group>
        <mesh position={[TRAIN_CENTER_X, -1.56, TRAIN_CENTER_Z]} receiveShadow>
            <boxGeometry args={[6.55, 0.2, TRAIN_LENGTH]} />
            <Material value={materials.blackSteel} />
        </mesh>
        <mesh position={[TRAIN_CENTER_X, 1.5, TRAIN_CENTER_Z]} castShadow>
            <boxGeometry args={[6.55, 0.24, TRAIN_LENGTH]} />
            <Material value={materials.blackSteel} />
        </mesh>
        <mesh position={[7.22, -0.02, TRAIN_CENTER_Z]} castShadow>
            <boxGeometry args={[0.2, 3.16, TRAIN_LENGTH]} />
            <Material value={materials.trainPaint} />
        </mesh>

        <mesh position={[4.05, 1.33, -12]}>
            <boxGeometry args={[0.18, 0.045, 31]} />
            <meshStandardMaterial
                color="#c59855"
                emissive="#b77c3f"
                emissiveIntensity={1.8}
                roughness={0.55}
            />
        </mesh>
        <mesh position={[4, -1.43, -13]} receiveShadow>
            <boxGeometry args={[1.75, 0.05, 35]} />
            <Material value={materials.wood} />
        </mesh>

        {[-2, -9, -16, -23].map((z) => (
            <group key={`interior-rib-${z}`}>
                <mesh position={[1.03, -0.02, z]}>
                    <boxGeometry args={[0.12, 2.85, 0.12]} />
                    <Material value={materials.oxidizedCopper} />
                </mesh>
                <mesh position={[6.9, -0.02, z]}>
                    <boxGeometry args={[0.12, 2.85, 0.12]} />
                    <Material value={materials.oxidizedCopper} />
                </mesh>
                <mesh position={[4, 1.21, z]}>
                    <boxGeometry args={[5.9, 0.1, 0.13]} />
                    <Material value={materials.oxidizedCopper} />
                </mesh>
            </group>
        ))}

        <pointLight position={[4, 0.7, -2.5]} color="#c69353" intensity={7} distance={18} decay={2} />
        <pointLight position={[4, 0.65, -17]} color="#826541" intensity={4} distance={15} decay={2} />
    </group>
);

const AgedTrain = ({ boarding, materials }) => {
    const trainRef = useRef();
    const trainWindows = WINDOW_POSITIONS.map((z) => ({ z, lit: z > -42 }));

    useFrame((state) => {
        if (!trainRef.current) return;
        trainRef.current.position.y = Math.sin(state.clock.elapsedTime * 1.55) * 0.004;
        trainRef.current.rotation.z = Math.sin(state.clock.elapsedTime * 0.73) * 0.00045;
    });

    return (
        <group ref={trainRef}>
            <TrainInterior materials={materials} />
            <mesh position={[TRAIN_CENTER_X, 1.47, TRAIN_CENTER_Z]} rotation={[Math.PI / 2, 0, 0]} castShadow>
                <cylinderGeometry args={[3.28, 3.28, TRAIN_LENGTH, 28, 1, false, 0, Math.PI]} />
                <Material value={materials.blackSteel} />
            </mesh>
            <mesh position={[TRAIN_CENTER_X, -1.58, TRAIN_CENTER_Z]} castShadow>
                <boxGeometry args={[6.7, 0.58, TRAIN_LENGTH]} />
                <Material value={materials.blackSteel} />
            </mesh>

            <mesh position={[TRAIN_SIDE_X - 0.04, 0, 6.75]}>
                <boxGeometry args={[0.19, 3.25, 2.5]} />
                <Material value={materials.trainPaint} />
            </mesh>
            <mesh position={[TRAIN_SIDE_X - 0.04, 0, -34.25]}>
                <boxGeometry args={[0.19, 3.25, 71.5]} />
                <Material value={materials.trainPaint} />
            </mesh>
            <mesh position={[TRAIN_SIDE_X - 0.04, 1.36, DOOR_Z]}>
                <boxGeometry args={[0.19, 0.54, 3]} />
                <Material value={materials.trainPaint} />
            </mesh>
            <mesh position={[TRAIN_SIDE_X - 0.04, -1.44, DOOR_Z]}>
                <boxGeometry args={[0.19, 0.34, 3]} />
                <Material value={materials.trainPaint} />
            </mesh>

            {trainWindows.map(({ z, lit }) => (
                <group key={`train-window-${z}`} position={[TRAIN_SIDE_X - 0.16, 0.42, z]}>
                    <mesh>
                        <boxGeometry args={[0.04, 1.08, 2.6]} />
                        <meshStandardMaterial
                            color="#241d16"
                            emissive={lit ? '#c78943' : '#171b1b'}
                            emissiveIntensity={lit ? 2.1 : 0.18}
                            roughness={0.52}
                            metalness={0.15}
                        />
                    </mesh>
                    <mesh position={[-0.035, 0, 0]}>
                        <boxGeometry args={[0.03, 1.25, 2.78]} />
                        <meshBasicMaterial color="#71543a" wireframe />
                    </mesh>
                </group>
            ))}

            {[0.96, -1.02].map((y) => (
                <mesh key={`train-trim-${y}`} position={[TRAIN_SIDE_X - 0.17, y, -31]}>
                    <boxGeometry args={[0.045, 0.07, 76]} />
                    <Material value={materials.oxidizedCopper} />
                </mesh>
            ))}

            <mesh position={[TRAIN_CENTER_X, 0, TRAIN_START_Z + 0.1]} castShadow>
                <boxGeometry args={[6.6, 3.24, 0.18]} />
                <Material value={materials.rustyMetal} />
            </mesh>
            {[[2.55, 0.42], [5.45, 0.42]].map(([x, y]) => (
                <group key={`tail-window-${x}`}>
                    <mesh position={[x, y, TRAIN_START_Z + 0.21]}>
                        <boxGeometry args={[2.2, 1.04, 0.04]} />
                        <meshStandardMaterial color="#11191a" roughness={0.42} metalness={0.28} />
                    </mesh>
                    <mesh position={[x, y, TRAIN_START_Z + 0.235]}>
                        <boxGeometry args={[2.38, 1.2, 0.025]} />
                        <meshBasicMaterial color="#71563a" wireframe />
                    </mesh>
                </group>
            ))}
            {[1.45, 6.55].map((x) => (
                <mesh key={`tail-light-${x}`} position={[x, -0.82, TRAIN_START_Z + 0.22]}>
                    <circleGeometry args={[0.16, 24]} />
                    <meshStandardMaterial
                        color="#bc4838"
                        emissive="#a23228"
                        emissiveIntensity={1.8}
                    />
                </mesh>
            ))}

            <mesh position={[TRAIN_SIDE_X - 0.19, -0.62, -2]} rotation={[0, -Math.PI / 2, 0]}>
                <planeGeometry args={[2.1, 0.78]} />
                <meshStandardMaterial
                    map={materials.trainLabelMap}
                    transparent
                    opacity={0.78}
                    roughness={0.9}
                />
            </mesh>

            <TrainDoor boarding={boarding} materials={materials} />
        </group>
    );
};

const MechanicalClock = ({ materials }) => {
    const secondHandRef = useRef();
    useFrame((state) => {
        if (secondHandRef.current) {
            secondHandRef.current.rotation.z = -state.clock.elapsedTime * (Math.PI / 30);
        }
    });

    return (
        <group position={[-1.25, 3.55, -9]}>
            <mesh position={[0, 0, -0.08]}>
                <cylinderGeometry args={[1.08, 1.08, 0.24, 36]} />
                <Material value={materials.oxidizedCopper} />
            </mesh>
            <mesh position={[0, 0, 0.08]}>
                <circleGeometry args={[0.92, 36]} />
                <meshStandardMaterial
                    map={materials.clockMap}
                    emissive="#8b734d"
                    emissiveMap={materials.clockMap}
                    emissiveIntensity={0.26}
                    roughness={0.72}
                />
            </mesh>
            <mesh position={[0, 0.17, 0.11]} rotation={[0, 0, -0.42]}>
                <boxGeometry args={[0.045, 0.48, 0.025]} />
                <meshBasicMaterial color="#211a12" />
            </mesh>
            <mesh ref={secondHandRef} position={[0, 0.26, 0.13]}>
                <boxGeometry args={[0.022, 0.7, 0.018]} />
                <meshBasicMaterial color="#7e271e" />
            </mesh>
            <mesh>
                <sphereGeometry args={[0.07, 12, 8]} />
                <meshBasicMaterial color="#1f1811" />
            </mesh>
        </group>
    );
};

const StationSign = ({ materials }) => (
    <group>
        <mesh position={[-5.35, 2.15, -13]}>
            <boxGeometry args={[4, 1.7, 0.18]} />
            <Material value={materials.rustyMetal} />
        </mesh>
        <mesh position={[-5.35, 2.15, -12.88]}>
            <planeGeometry args={[3.75, 1.45]} />
            <meshStandardMaterial
                map={materials.stationSignMap}
                emissive="#8b612e"
                emissiveMap={materials.stationSignMap}
                emissiveIntensity={0.45}
                roughness={0.72}
            />
        </mesh>

        <mesh position={[-0.75, 2.05, -20]}>
            <boxGeometry args={[2.15, 1.45, 0.18]} />
            <Material value={materials.rustyMetal} />
        </mesh>
        <mesh position={[-0.75, 2.05, -19.88]}>
            <planeGeometry args={[1.95, 1.25]} />
            <meshStandardMaterial
                map={materials.trackSignMap}
                emissive="#65342c"
                emissiveMap={materials.trackSignMap}
                emissiveIntensity={0.4}
                roughness={0.78}
            />
        </mesh>
    </group>
);

const RedSignal = ({ materials }) => {
    const lightRef = useRef();
    const lensRef = useRef();
    useFrame((state) => {
        const pulse = 0.65 + ((Math.sin(state.clock.elapsedTime * 0.72) + 1) * 0.18);
        if (lightRef.current) lightRef.current.intensity = 7 + (pulse * 4);
        if (lensRef.current) lensRef.current.material.emissiveIntensity = 1.3 + pulse;
    });

    return (
        <group position={[-0.1, -0.15, -11]}>
            <mesh position={[0, -0.35, 0]} castShadow>
                <cylinderGeometry args={[0.1, 0.14, 3.1, 10]} />
                <Material value={materials.rustyMetal} />
            </mesh>
            <mesh position={[0, 1.15, 0]}>
                <boxGeometry args={[0.68, 0.88, 0.45]} />
                <Material value={materials.blackSteel} />
            </mesh>
            <mesh ref={lensRef} position={[0, 1.22, 0.25]}>
                <circleGeometry args={[0.18, 24]} />
                <meshStandardMaterial color="#c23f31" emissive="#a62f26" emissiveIntensity={1.8} />
            </mesh>
            <pointLight ref={lightRef} position={[0, 1.2, 0.5]} color="#c0392f" intensity={9} distance={7} decay={2} />
        </group>
    );
};

const PlatformProps = ({ materials }) => (
    <group>
        <group position={[-7.35, -0.85, -2]}>
            <mesh position={[0, 0.3, 0]} castShadow>
                <boxGeometry args={[2.8, 0.18, 0.7]} />
                <Material value={materials.wood} />
            </mesh>
            {[-1.12, 1.12].map((x) => (
                <mesh key={`bench-leg-${x}`} position={[x, -0.28, 0]} castShadow>
                    <boxGeometry args={[0.14, 1.02, 0.55]} />
                    <Material value={materials.rustyMetal} />
                </mesh>
            ))}
        </group>

        {[
            [-8.45, -1.05, 2.1, 0.7, 1.2, 0.52],
            [-7.7, -1.18, 2.45, 0.82, 0.92, 0.62],
            [-8.65, -1.27, -15.4, 0.66, 0.72, 0.55]
        ].map(([x, y, z, width, height, depth], index) => (
            <group key={`luggage-${index}`} position={[x, y, z]} rotation={[0, 0.1 * index, 0]}>
                <mesh castShadow>
                    <boxGeometry args={[width, height, depth]} />
                    <Material value={materials.leather} />
                </mesh>
                <mesh position={[0, (height / 2) + 0.1, 0]}>
                    <torusGeometry args={[0.15, 0.035, 6, 12, Math.PI]} />
                    <Material value={materials.rustyMetal} />
                </mesh>
            </group>
        ))}

        <group position={[-9.75, -0.35, -18]}>
            <mesh castShadow>
                <boxGeometry args={[0.72, 2.15, 1.55]} />
                <Material value={materials.rustyMetal} />
            </mesh>
            {[0.45, 0, -0.45].map((z) => (
                <mesh key={`box-slot-${z}`} position={[0.38, 0.35, z]}>
                    <boxGeometry args={[0.03, 0.13, 0.55]} />
                    <meshStandardMaterial color="#151718" roughness={0.88} />
                </mesh>
            ))}
        </group>

        <RedSignal materials={materials} />
    </group>
);

const Dust = ({ count, texture }) => {
    const pointsRef = useRef();
    const positions = useMemo(() => {
        const values = new Float32Array(count * 3);
        let state = 937;
        const random = () => {
            state = ((state * 1664525) + 1013904223) >>> 0;
            return state / 4294967296;
        };
        for (let index = 0; index < count; index += 1) {
            values[(index * 3)] = -9 + (random() * 17);
            values[(index * 3) + 1] = FLOOR_Y + 0.4 + (random() * 6.5);
            values[(index * 3) + 2] = 12 - (random() * 94);
        }
        return values;
    }, [count]);

    useFrame((state) => {
        if (!pointsRef.current) return;
        pointsRef.current.rotation.y = Math.sin(state.clock.elapsedTime * 0.05) * 0.012;
        pointsRef.current.position.y = Math.sin(state.clock.elapsedTime * 0.12) * 0.035;
    });

    if (count === 0) return null;

    return (
        <points ref={pointsRef}>
            <bufferGeometry>
                <bufferAttribute attach="attributes-position" args={[positions, 3]} />
            </bufferGeometry>
            <pointsMaterial
                map={texture}
                color="#b9aa8c"
                size={0.055}
                transparent
                opacity={0.32}
                depthWrite={false}
                sizeAttenuation
            />
        </points>
    );
};

const Steam = ({ texture }) => {
    const steamRefs = useRef([]);
    const origins = useMemo(() => [
        new THREE.Vector3(-0.25, FLOOR_Y + 0.12, -17),
        new THREE.Vector3(-9.65, FLOOR_Y + 0.6, -37),
        new THREE.Vector3(0.2, FLOOR_Y + 0.18, -53)
    ], []);

    useFrame((state) => {
        steamRefs.current.forEach((sprite, index) => {
            if (!sprite) return;
            const cycle = ((state.clock.elapsedTime * (0.12 + (index * 0.018))) + (index * 0.31)) % 1;
            sprite.position.y = origins[index].y + (cycle * 2.2);
            sprite.position.x = origins[index].x + (Math.sin((cycle * Math.PI * 2) + index) * 0.18);
            sprite.material.opacity = Math.sin(cycle * Math.PI) * 0.14;
            const scale = 0.7 + (cycle * 1.25);
            sprite.scale.set(scale, scale, scale);
        });
    });

    return origins.map((origin, index) => (
        <sprite
            key={`steam-${origin.z}`}
            ref={(node) => { steamRefs.current[index] = node; }}
            position={origin}
            scale={[0.8, 0.8, 0.8]}
        >
            <spriteMaterial
                map={texture}
                color="#91a7aa"
                transparent
                opacity={0.12}
                depthWrite={false}
            />
        </sprite>
    ));
};

const Atmosphere = ({ materials, quality }) => (
    <group>
        <Dust count={quality.particles} texture={materials.dustMap} />
        {quality.steam && <Steam texture={materials.steamMap} />}

        <mesh position={[-1, 0.45, -88]}>
            <planeGeometry args={[15, 10]} />
            <meshBasicMaterial color="#020405" />
        </mesh>
        <mesh position={[-1, 0.6, -84.5]}>
            <circleGeometry args={[1.05, 32]} />
            <meshBasicMaterial color="#71858b" transparent opacity={0.26} />
        </mesh>
        <pointLight position={[-1, 0.6, -82]} color="#a2c2c9" intensity={21} distance={25} decay={2} />
    </group>
);

const CinematicEffects = ({ enabled }) => {
    if (!enabled) return null;
    return (
        <EffectComposer multisampling={0}>
            <Bloom
                intensity={0.38}
                luminanceThreshold={0.78}
                luminanceSmoothing={0.7}
                mipmapBlur
            />
        </EffectComposer>
    );
};

const CinematicStationScene = ({
    boarding,
    quality,
    onBoardingComplete,
    cameraActive = true
}) => {
    const materials = useMemo(() => createStationMaterials(quality), [quality]);

    useEffect(() => () => disposeStationMaterials(materials), [materials]);

    return (
        <>
            <color attach="background" args={['#070a0c']} />
            <fogExp2 attach="fog" args={['#0c171b', 0.024]} />

            <hemisphereLight color="#637c86" groundColor="#100d0a" intensity={0.72} />
            <ambientLight color="#526a73" intensity={0.16} />
            <directionalLight
                position={[-5, 9, 10]}
                color="#77929b"
                intensity={1.35}
                castShadow={quality.shadows}
                shadow-mapSize={[1024, 1024]}
                shadow-camera-left={-14}
                shadow-camera-right={14}
                shadow-camera-top={10}
                shadow-camera-bottom={-5}
            />

            <CameraRig
                active={cameraActive}
                boarding={boarding}
                onComplete={onBoardingComplete}
            />
            <BrickWall materials={materials} />
            <VaultStructure materials={materials} />
            <WetPlatform materials={materials} quality={quality} />
            <TrackBed materials={materials} />
            <PlatformLights materials={materials} quality={quality} />
            <AgedTrain boarding={boarding} materials={materials} />
            <MechanicalClock materials={materials} />
            <StationSign materials={materials} />
            <PlatformProps materials={materials} />
            <Atmosphere materials={materials} quality={quality} />
            <CinematicEffects enabled={quality.bloom} />
        </>
    );
};

export default CinematicStationScene;
