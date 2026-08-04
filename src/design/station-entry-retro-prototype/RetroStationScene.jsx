import { useEffect, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';

const FLOOR_Y = -1.75;
const TRAIN_SIDE_X = -3.4;
const DOOR_Z = 4;
const TRAIN_START_Z = 8;
const TRAIN_END_Z = -66;
const TRAIN_CENTER_Z = (TRAIN_START_Z + TRAIN_END_Z) / 2;
const TRAIN_LENGTH = TRAIN_START_Z - TRAIN_END_Z;

const PALETTE = {
    background: '#080806',
    fog: '#241d15',
    iron: '#302920',
    ironLight: '#493b2c',
    inset: '#100f0d',
    brass: '#7d6240',
    brassLight: '#ad8652',
    platform: '#352d24',
    glass: '#171815',
    amber: '#c58b48',
    red: '#7e261e'
};

const MetalMaterial = ({ color = PALETTE.iron, roughness = 0.78, metalness = 0.62 }) => (
    <meshStandardMaterial color={color} roughness={roughness} metalness={metalness} />
);

const CameraRig = ({ boarding, onComplete }) => {
    const { camera } = useThree();
    const progressRef = useRef(0);
    const completionSentRef = useRef(false);
    const startPosition = useRef(new THREE.Vector3(-8, 0.35, 14));
    const endPosition = useRef(new THREE.Vector3(0.15, 0.2, DOOR_Z));
    const startLookAt = useRef(new THREE.Vector3(0, -0.05, -15));
    const endLookAt = useRef(new THREE.Vector3(0, 0.05, -16));
    const lookAt = useRef(new THREE.Vector3());

    useEffect(() => {
        if (!boarding) {
            progressRef.current = 0;
            completionSentRef.current = false;
        }
    }, [boarding]);

    useFrame((_, delta) => {
        progressRef.current = THREE.MathUtils.damp(
            progressRef.current,
            boarding ? 1 : 0,
            boarding ? 1.55 : 3,
            delta
        );

        const rawProgress = progressRef.current;
        const easedProgress = rawProgress * rawProgress * (3 - (2 * rawProgress));
        camera.position.lerpVectors(startPosition.current, endPosition.current, easedProgress);
        lookAt.current.lerpVectors(startLookAt.current, endLookAt.current, easedProgress);
        camera.lookAt(lookAt.current);

        if (boarding && rawProgress > 0.985 && !completionSentRef.current) {
            completionSentRef.current = true;
            onComplete?.();
        }
    });

    return null;
};

const RetroBoardingDoor = ({ boarding }) => {
    const forwardPanelRef = useRef();
    const rearPanelRef = useRef();
    const openRef = useRef(0.5);

    useFrame((_, delta) => {
        openRef.current = THREE.MathUtils.damp(openRef.current, boarding ? 1 : 0.5, 3.8, delta);
        const offset = 0.62 + (openRef.current * 0.82);
        if (forwardPanelRef.current) forwardPanelRef.current.position.z = offset;
        if (rearPanelRef.current) rearPanelRef.current.position.z = -offset;
    });

    return (
        <group position={[TRAIN_SIDE_X, -0.15, DOOR_Z]}>
            <mesh position={[0.7, -0.1, 0]}>
                <boxGeometry args={[1.25, 3.1, 2.65]} />
                <meshStandardMaterial
                    color="#4e3824"
                    emissive="#6e421e"
                    emissiveIntensity={0.7}
                    roughness={0.78}
                    metalness={0.35}
                />
            </mesh>
            <pointLight position={[-0.2, 0.2, 0]} color="#d5964b" intensity={26} distance={10} decay={2} />

            <mesh position={[-0.06, 1.62, 0]}>
                <boxGeometry args={[0.2, 0.18, 3.18]} />
                <MetalMaterial color={PALETTE.brass} roughness={0.65} metalness={0.8} />
            </mesh>
            {[-1.55, 1.55].map((z) => (
                <mesh key={z} position={[-0.06, 0.05, z]}>
                    <boxGeometry args={[0.2, 3.3, 0.16]} />
                    <MetalMaterial color={PALETTE.brass} roughness={0.65} metalness={0.8} />
                </mesh>
            ))}

            <mesh ref={forwardPanelRef} position={[-0.16, 0, 1.05]} castShadow>
                <boxGeometry args={[0.14, 2.85, 1.18]} />
                <MetalMaterial color="#29231d" roughness={0.72} metalness={0.68} />
            </mesh>
            <mesh ref={rearPanelRef} position={[-0.16, 0, -1.05]} castShadow>
                <boxGeometry args={[0.14, 2.85, 1.18]} />
                <MetalMaterial color="#29231d" roughness={0.72} metalness={0.68} />
            </mesh>

            {[-1.48, 1.48].map((z) => (
                <mesh key={`lamp-${z}`} position={[-0.28, 0, z]}>
                    <boxGeometry args={[0.05, 1.1, 0.05]} />
                    <meshStandardMaterial
                        color={PALETTE.amber}
                        emissive={PALETTE.amber}
                        emissiveIntensity={2.8}
                    />
                </mesh>
            ))}
        </group>
    );
};

const RetroTrain = ({ boarding }) => {
    const windowPositions = [-7, -15, -23, -31, -39, -47, -55];
    const ribPositions = [6, 1.8, -1.8, -5, -10.8, -13.2, -18.8, -21.2, -26.8, -29.2, -34.8, -37.2, -42.8, -45.2, -50.8, -53.2, -58.8, -62];

    return (
        <group>
            <mesh position={[0, FLOOR_Y + 0.12, TRAIN_CENTER_Z]} receiveShadow>
                <boxGeometry args={[6.8, 0.24, TRAIN_LENGTH]} />
                <MetalMaterial color="#151310" roughness={0.9} metalness={0.72} />
            </mesh>
            <mesh position={[0, 1.75, TRAIN_CENTER_Z]} castShadow>
                <boxGeometry args={[6.8, 0.32, TRAIN_LENGTH]} />
                <MetalMaterial color="#171512" roughness={0.86} metalness={0.75} />
            </mesh>
            <mesh position={[3.4, 0, TRAIN_CENTER_Z]}>
                <boxGeometry args={[0.18, 3.5, TRAIN_LENGTH]} />
                <MetalMaterial />
            </mesh>

            <mesh position={[TRAIN_SIDE_X, 0, 6.75]} castShadow receiveShadow>
                <boxGeometry args={[0.18, 3.5, 2.5]} />
                <MetalMaterial />
            </mesh>
            <mesh position={[TRAIN_SIDE_X, 0, -31.75]} castShadow receiveShadow>
                <boxGeometry args={[0.18, 3.5, 67.5]} />
                <MetalMaterial />
            </mesh>
            <mesh position={[TRAIN_SIDE_X, 1.46, DOOR_Z]}>
                <boxGeometry args={[0.18, 0.58, 3]} />
                <MetalMaterial />
            </mesh>
            <mesh position={[TRAIN_SIDE_X, -1.53, DOOR_Z]}>
                <boxGeometry args={[0.18, 0.42, 3]} />
                <MetalMaterial />
            </mesh>

            <mesh position={[0, 0, TRAIN_START_Z]} castShadow>
                <boxGeometry args={[6.8, 3.5, 0.22]} />
                <MetalMaterial color="#252019" roughness={0.82} metalness={0.64} />
            </mesh>
            {[-1.45, 1.45].map((x) => (
                <group key={`front-window-${x}`}>
                    <mesh position={[x, 0.45, TRAIN_START_Z + 0.13]}>
                        <boxGeometry args={[2.15, 1.05, 0.05]} />
                        <meshStandardMaterial
                            color={PALETTE.glass}
                            emissive="#2d2014"
                            emissiveIntensity={0.24}
                            roughness={0.38}
                            metalness={0.42}
                        />
                    </mesh>
                    <mesh position={[x, 0.45, TRAIN_START_Z + 0.16]}>
                        <boxGeometry args={[2.34, 1.22, 0.025]} />
                        <meshBasicMaterial color="#7b6241" wireframe />
                    </mesh>
                </group>
            ))}
            {[-2.35, 2.35].map((x) => (
                <mesh key={`front-light-${x}`} position={[x, -0.78, TRAIN_START_Z + 0.15]}>
                    <circleGeometry args={[0.18, 24]} />
                    <meshStandardMaterial
                        color={PALETTE.amber}
                        emissive={PALETTE.amber}
                        emissiveIntensity={2.5}
                    />
                </mesh>
            ))}

            {ribPositions.map((z) => (
                <mesh key={`rib-${z}`} position={[-3.52, 0, z]} castShadow>
                    <boxGeometry args={[0.08, 3.28, 0.09]} />
                    <MetalMaterial color={PALETTE.brass} roughness={0.7} metalness={0.75} />
                </mesh>
            ))}
            {[0.98, -0.98].map((y) => (
                <mesh key={`trim-${y}`} position={[-3.53, y, -29]}>
                    <boxGeometry args={[0.06, 0.07, 73]} />
                    <MetalMaterial color={PALETTE.brass} roughness={0.66} metalness={0.78} />
                </mesh>
            ))}

            {windowPositions.map((z, index) => (
                <group key={`window-${z}`} position={[-3.54, 0.42, z]}>
                    <mesh>
                        <boxGeometry args={[0.06, 1.02, 2.45]} />
                        <meshStandardMaterial
                            color={PALETTE.glass}
                            emissive={index < 3 ? '#432e19' : '#11110f'}
                            emissiveIntensity={index < 3 ? 0.48 : 0.12}
                            roughness={0.4}
                            metalness={0.35}
                        />
                    </mesh>
                    <mesh position={[-0.04, 0, 0]}>
                        <boxGeometry args={[0.035, 1.17, 2.65]} />
                        <meshBasicMaterial color="#7c6648" wireframe />
                    </mesh>
                </group>
            ))}

            <RetroBoardingDoor boarding={boarding} />
        </group>
    );
};

const TunnelAndPlatform = () => {
    const archPositions = [8, -4, -16, -28, -40, -52, -64];
    const lampPositions = [2, -10, -22, -34, -46, -58];
    const floorSeams = Array.from({ length: 27 }, (_, index) => 7 - (index * 2.7));

    return (
        <group>
            <mesh position={[-7.1, FLOOR_Y - 0.18, -29]} receiveShadow>
                <boxGeometry args={[7.4, 0.38, 76]} />
                <meshStandardMaterial color={PALETTE.platform} roughness={0.48} metalness={0.3} />
            </mesh>
            <mesh position={[-3.75, FLOOR_Y + 0.035, -29]} receiveShadow>
                <boxGeometry args={[0.34, 0.06, 76]} />
                <meshStandardMaterial color={PALETTE.brass} roughness={0.78} metalness={0.4} />
            </mesh>
            <mesh position={[-7.2, FLOOR_Y - 0.37, -29]} rotation={[-Math.PI / 2, 0, 0]}>
                <planeGeometry args={[7.1, 75]} />
                    <meshStandardMaterial color="#19140f" roughness={0.28} metalness={0.5} />
            </mesh>

            {floorSeams.map((z) => (
                <mesh key={`floor-seam-${z}`} position={[-7.15, FLOOR_Y + 0.022, z]}>
                    <boxGeometry args={[6.5, 0.022, 0.045]} />
                    <meshStandardMaterial color="#534535" roughness={0.8} metalness={0.3} />
                </mesh>
            ))}

            {archPositions.map((z) => (
                <group key={`arch-${z}`}>
                    <mesh position={[-2.8, FLOOR_Y, z]}>
                        <torusGeometry args={[8, 0.16, 8, 48, Math.PI]} />
                        <MetalMaterial color="#4b3d2d" roughness={0.72} metalness={0.74} />
                    </mesh>
                    {[-10.8, 5.2].map((x) => (
                        <mesh key={x} position={[x, 0.45, z]} castShadow>
                            <boxGeometry args={[0.3, 4.4, 0.3]} />
                            <MetalMaterial color="#3e3327" roughness={0.76} metalness={0.68} />
                        </mesh>
                    ))}
                </group>
            ))}

            {lampPositions.map((z) => (
                <group key={`lamp-${z}`} position={[-2.8, 3.2, z]}>
                    <mesh position={[0, 0.4, 0]}>
                        <cylinderGeometry args={[0.03, 0.03, 0.8, 8]} />
                        <MetalMaterial color="#4b3d2d" />
                    </mesh>
                    <mesh rotation={[Math.PI / 2, 0, 0]}>
                        <cylinderGeometry args={[0.34, 0.46, 0.16, 18]} />
                        <MetalMaterial color="#32281e" />
                    </mesh>
                    <pointLight position={[0, -0.18, 0]} color="#b67d40" intensity={13} distance={12} decay={2} />
                </group>
            ))}

            <mesh position={[-2.8, 5.7, -29]} castShadow>
                <boxGeometry args={[15.8, 0.18, 76]} />
                <MetalMaterial color="#15120f" roughness={0.9} metalness={0.66} />
            </mesh>
        </group>
    );
};

const RetroStationScene = ({ boarding, onBoardingComplete }) => (
    <>
        <color attach="background" args={[PALETTE.background]} />
        <fogExp2 attach="fog" args={[PALETTE.fog, 0.026]} />

        <hemisphereLight color="#8f7656" groundColor="#100d09" intensity={2.15} />
        <ambientLight color="#765d41" intensity={0.52} />
        <directionalLight
            position={[-6, 10, 8]}
            color="#b69669"
            intensity={3.15}
            castShadow
            shadow-mapSize={[1024, 1024]}
        />
        <pointLight position={[-5.5, 0.8, 8]} color="#a66b35" intensity={11} distance={16} decay={2} />

        <CameraRig boarding={boarding} onComplete={onBoardingComplete} />
        <TunnelAndPlatform />
        <RetroTrain boarding={boarding} />
    </>
);

export default RetroStationScene;
