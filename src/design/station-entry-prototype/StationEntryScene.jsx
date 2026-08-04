import { useEffect, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';

const PLATFORM_Y = -1.75;
const TRAIN_SIDE_X = 3.4;
const TRAIN_START_Z = 8;
const TRAIN_END_Z = -62;
const TRAIN_CENTER_Z = (TRAIN_START_Z + TRAIN_END_Z) / 2;
const TRAIN_LENGTH = TRAIN_START_Z - TRAIN_END_Z;

const COLORS = {
    sky: '#101a20',
    fog: '#263941',
    platform: '#343b3d',
    concreteEdge: '#51595a',
    warning: '#a68042',
    train: '#323d40',
    trainInset: '#1b2528',
    metalEdge: '#687477',
    glass: '#213238',
    amber: '#d39a50'
};

const CameraRig = ({ boarding, onComplete }) => {
    const { camera } = useThree();
    const progressRef = useRef(0);
    const completionSentRef = useRef(false);
    const startPosition = useRef(new THREE.Vector3(9, 0.25, 11));
    const endPosition = useRef(new THREE.Vector3(0.25, 0.2, -1));
    const startLookAt = useRef(new THREE.Vector3(TRAIN_SIDE_X, -0.1, 0));
    const endLookAt = useRef(new THREE.Vector3(0, 0.05, -15));
    const lookAt = useRef(new THREE.Vector3());

    useEffect(() => {
        if (!boarding) {
            progressRef.current = 0;
            completionSentRef.current = false;
        }
    }, [boarding]);

    useFrame((_, delta) => {
        const targetProgress = boarding ? 1 : 0;
        progressRef.current = THREE.MathUtils.damp(
            progressRef.current,
            targetProgress,
            boarding ? 1.7 : 3,
            delta
        );

        const rawProgress = progressRef.current;
        const easedProgress = rawProgress * rawProgress * (3 - (2 * rawProgress));
        camera.position.lerpVectors(
            startPosition.current,
            endPosition.current,
            easedProgress
        );
        lookAt.current.lerpVectors(
            startLookAt.current,
            endLookAt.current,
            easedProgress
        );
        camera.lookAt(lookAt.current);

        if (boarding && rawProgress > 0.985 && !completionSentRef.current) {
            completionSentRef.current = true;
            onComplete?.();
        }
    });

    return null;
};

const StandardMetal = ({ color = COLORS.train, roughness = 0.82, metalness = 0.58 }) => (
    <meshStandardMaterial color={color} roughness={roughness} metalness={metalness} />
);

const BoardingDoor = ({ boarding }) => {
    const leftPanelRef = useRef();
    const rightPanelRef = useRef();
    const glowRef = useRef();
    const openRef = useRef(0.62);

    useFrame((state, delta) => {
        openRef.current = THREE.MathUtils.damp(
            openRef.current,
            boarding ? 1 : 0.62,
            4,
            delta
        );
        const panelOffset = 0.64 + (openRef.current * 0.82);

        if (leftPanelRef.current) leftPanelRef.current.position.z = panelOffset;
        if (rightPanelRef.current) rightPanelRef.current.position.z = -panelOffset;
        if (glowRef.current) {
            glowRef.current.intensity = 22 + (Math.sin(state.clock.elapsedTime * 1.7) * 2);
        }
    });

    return (
        <group position={[TRAIN_SIDE_X, -0.15, 0]}>
            <mesh position={[-0.75, -0.15, 0]}>
                <boxGeometry args={[1.4, 3.15, 2.7]} />
                <meshStandardMaterial
                    color="#5c4730"
                    emissive="#8a5525"
                    emissiveIntensity={0.45}
                    roughness={0.78}
                    metalness={0.35}
                />
            </mesh>

            <pointLight
                ref={glowRef}
                position={[0.7, 0.2, 0]}
                color="#f0ad58"
                intensity={24}
                distance={9}
                decay={2}
            />

            <mesh position={[0.05, 1.62, 0]}>
                <boxGeometry args={[0.24, 0.18, 3.25]} />
                <StandardMetal color={COLORS.metalEdge} roughness={0.66} metalness={0.76} />
            </mesh>
            {[-1.58, 1.58].map((z) => (
                <mesh key={z} position={[0.05, 0.05, z]}>
                    <boxGeometry args={[0.24, 3.3, 0.18]} />
                    <StandardMetal color={COLORS.metalEdge} roughness={0.66} metalness={0.76} />
                </mesh>
            ))}

            <mesh ref={leftPanelRef} position={[0.16, 0, 1.15]} castShadow>
                <boxGeometry args={[0.16, 2.85, 1.18]} />
                <meshStandardMaterial color="#2b3436" roughness={0.76} metalness={0.72} />
            </mesh>
            <mesh ref={rightPanelRef} position={[0.16, 0, -1.15]} castShadow>
                <boxGeometry args={[0.16, 2.85, 1.18]} />
                <meshStandardMaterial color="#2b3436" roughness={0.76} metalness={0.72} />
            </mesh>

            {[-1.46, 1.46].map((z) => (
                <mesh key={`door-light-${z}`} position={[0.3, 0, z]}>
                    <boxGeometry args={[0.06, 1.35, 0.055]} />
                    <meshStandardMaterial
                        color={COLORS.amber}
                        emissive={COLORS.amber}
                        emissiveIntensity={3.2}
                    />
                </mesh>
            ))}

            <mesh position={[0.28, -1.58, 0]}>
                <boxGeometry args={[0.65, 0.16, 3.25]} />
                <StandardMetal color="#6e6758" roughness={0.72} metalness={0.58} />
            </mesh>
        </group>
    );
};

const TrainExterior = ({ boarding }) => {
    const windowPositions = [-9, -18, -27, -36, -45, -54];
    const ribPositions = [6, 3, -3, -6, -12, -15, -21, -24, -30, -33, -39, -42, -48, -51, -57, -60];

    return (
        <group>
            <mesh position={[0, PLATFORM_Y + 0.12, TRAIN_CENTER_Z]} receiveShadow>
                <boxGeometry args={[6.8, 0.24, TRAIN_LENGTH]} />
                <StandardMetal color="#171e20" roughness={0.9} metalness={0.68} />
            </mesh>
            <mesh position={[0, 1.78, TRAIN_CENTER_Z]} castShadow>
                <boxGeometry args={[6.8, 0.3, TRAIN_LENGTH]} />
                <StandardMetal color="#182124" roughness={0.86} metalness={0.72} />
            </mesh>
            <mesh position={[-3.4, 0, TRAIN_CENTER_Z]}>
                <boxGeometry args={[0.18, 3.55, TRAIN_LENGTH]} />
                <StandardMetal />
            </mesh>

            <mesh position={[TRAIN_SIDE_X, 0, 4.75]} castShadow receiveShadow>
                <boxGeometry args={[0.18, 3.55, 6.5]} />
                <StandardMetal />
            </mesh>
            <mesh position={[TRAIN_SIDE_X, 0, -31.75]} castShadow receiveShadow>
                <boxGeometry args={[0.18, 3.55, 60.5]} />
                <StandardMetal />
            </mesh>
            <mesh position={[TRAIN_SIDE_X, 1.48, 0]} castShadow>
                <boxGeometry args={[0.18, 0.58, 3]} />
                <StandardMetal />
            </mesh>
            <mesh position={[TRAIN_SIDE_X, -1.55, 0]} castShadow>
                <boxGeometry args={[0.18, 0.4, 3]} />
                <StandardMetal />
            </mesh>
            <mesh position={[0, 0, TRAIN_START_Z]} castShadow>
                <boxGeometry args={[6.8, 3.55, 0.2]} />
                <StandardMetal color="#1b2427" />
            </mesh>

            {ribPositions.map((z) => (
                <mesh key={`rib-${z}`} position={[3.52, 0, z]} castShadow>
                    <boxGeometry args={[0.08, 3.35, 0.11]} />
                    <StandardMetal color={COLORS.metalEdge} roughness={0.74} metalness={0.76} />
                </mesh>
            ))}

            {windowPositions.map((z, index) => (
                <group key={`window-${z}`} position={[3.53, 0.45, z]}>
                    <mesh>
                        <boxGeometry args={[0.08, 1.05, 2.6]} />
                        <meshStandardMaterial
                            color={COLORS.glass}
                            emissive={index < 2 ? '#4d351e' : '#101b20'}
                            emissiveIntensity={index < 2 ? 0.55 : 0.18}
                            roughness={0.4}
                            metalness={0.25}
                        />
                    </mesh>
                    <mesh position={[0.05, 0, 0]}>
                        <boxGeometry args={[0.04, 1.2, 2.82]} />
                        <meshBasicMaterial color="#667073" wireframe />
                    </mesh>
                </group>
            ))}

            <BoardingDoor boarding={boarding} />
        </group>
    );
};

const Platform = () => {
    const columnPositions = [5, -13, -31, -49];
    const markerPositions = Array.from({ length: 24 }, (_, index) => 6 - (index * 2.7));

    return (
        <group>
            <mesh position={[8.2, PLATFORM_Y - 0.18, -28]} receiveShadow>
                <boxGeometry args={[9.3, 0.38, 78]} />
                <meshStandardMaterial color={COLORS.platform} roughness={0.98} metalness={0.05} />
            </mesh>
            <mesh position={[3.82, PLATFORM_Y + 0.035, -28]} receiveShadow>
                <boxGeometry args={[0.42, 0.07, 78]} />
                <meshStandardMaterial color={COLORS.warning} roughness={0.95} metalness={0.08} />
            </mesh>
            <mesh position={[4.32, PLATFORM_Y + 0.025, -28]} receiveShadow>
                <boxGeometry args={[0.5, 0.055, 78]} />
                <meshStandardMaterial color={COLORS.concreteEdge} roughness={1} />
            </mesh>

            {markerPositions.map((z) => (
                <mesh key={`marker-${z}`} position={[4.32, PLATFORM_Y + 0.06, z]}>
                    <boxGeometry args={[0.28, 0.035, 0.12]} />
                    <meshStandardMaterial color="#7d735b" roughness={0.94} />
                </mesh>
            ))}

            <mesh position={[8.7, 3.05, -25]} castShadow>
                <boxGeometry args={[8.4, 0.22, 72]} />
                <StandardMetal color="#151c1f" roughness={0.9} metalness={0.64} />
            </mesh>

            {columnPositions.map((z) => (
                <group key={`column-${z}`} position={[10.4, 0.6, z]}>
                    <mesh castShadow>
                        <boxGeometry args={[0.34, 4.7, 0.34]} />
                        <StandardMetal color="#303a3d" roughness={0.86} metalness={0.56} />
                    </mesh>
                    {[0.9, 0.25, -0.4].map((y) => (
                        <mesh key={y} position={[-0.19, y, 0]}>
                            <boxGeometry args={[0.04, 0.32, 0.38]} />
                            <meshStandardMaterial color="#806938" roughness={0.9} />
                        </mesh>
                    ))}
                    <pointLight
                        position={[-1.8, 2.05, 0]}
                        color="#7f9aa3"
                        intensity={13}
                        distance={13}
                        decay={2}
                    />
                </group>
            ))}

            <group position={[9.6, 0.2, -8]}>
                <mesh position={[0, 0.9, 0]} castShadow>
                    <boxGeometry args={[0.18, 1.5, 4.4]} />
                    <StandardMetal color="#101719" roughness={0.86} metalness={0.7} />
                </mesh>
                {[1.45, 0, -1.45].map((z) => (
                    <mesh key={z} position={[-0.12, 0.9, z]}>
                        <boxGeometry args={[0.04, 0.1, 0.8]} />
                        <meshStandardMaterial
                            color="#8f6c38"
                            emissive="#52381d"
                            emissiveIntensity={0.45}
                        />
                    </mesh>
                ))}
            </group>
        </group>
    );
};

const BackgroundRuins = () => (
    <group>
        {[
            [18, -1, -42, 7, 8, 8],
            [22, 0, -58, 9, 11, 7],
            [17, -0.5, -72, 6, 9, 6],
            [-12, -0.5, -70, 12, 10, 8]
        ].map(([x, y, z, width, height, depth]) => (
            <mesh key={`${x}-${z}`} position={[x, y, z]}>
                <boxGeometry args={[width, height, depth]} />
                <meshStandardMaterial color="#11191d" roughness={1} metalness={0.08} />
            </mesh>
        ))}
    </group>
);

const StationEntryScene = ({ boarding, onBoardingComplete }) => (
    <>
        <color attach="background" args={[COLORS.sky]} />
        <fogExp2 attach="fog" args={[COLORS.fog, 0.025]} />

        <hemisphereLight color="#9aadb5" groundColor="#1d1915" intensity={2.8} />
        <ambientLight color="#6e8088" intensity={0.55} />
        <directionalLight
            position={[8, 10, 9]}
            color="#a4b2b6"
            intensity={3.6}
            castShadow
            shadow-mapSize={[1024, 1024]}
        />

        <CameraRig boarding={boarding} onComplete={onBoardingComplete} />
        <TrainExterior boarding={boarding} />
        <Platform />
        <BackgroundRuins />
    </>
);

export default StationEntryScene;
