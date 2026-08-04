import { useEffect, useMemo } from 'react';
import { Edges } from '@react-three/drei';
import * as THREE from 'three';

import { INK_BLACK, INK_GRAY } from '../entrance/lineArtMaterials';
import { TRAIN_CARRIAGE_FLOOR_Y } from './trainInteriorStyle';

const FLOOR_WIDTH = 6.5;
const FLOOR_HEIGHT = 0.16;
const LONGITUDINAL_SEAMS = Object.freeze([-3.04, -2.28, -1.45, 1.45, 2.28, 3.04]);
const WEAR_TEMPLATE = Object.freeze([
    [-0.9, 5.6, -0.45, 6.05],
    [0.8, 11.2, 0.3, 11.75],
    [-0.55, 17.4, 0.15, 18.1],
    [0.9, 23.2, 0.25, 23.85],
    [-1.05, 29.8, -0.4, 30.15],
    [0.4, 37.6, 1.05, 38.3]
]);

const Material = ({ value }) => <primitive object={value} attach="material" />;

const LineArtCarriageFloor = ({
    materials,
    centerX = 0,
    centerZ = 0,
    length,
    floorCenterY = TRAIN_CARRIAGE_FLOOR_Y,
    lowDetail = false
}) => {
    const surfaceY = floorCenterY + (FLOOR_HEIGHT / 2);
    const startZ = centerZ + (length / 2);
    const endZ = centerZ - (length / 2);

    const floorSeamGeometry = useMemo(() => {
        const positions = [];

        LONGITUDINAL_SEAMS.forEach((x) => {
            positions.push(
                centerX + x,
                surfaceY + 0.028,
                startZ - 0.65,
                centerX + x,
                surfaceY + 0.028,
                endZ + 0.65
            );
        });
        for (let z = startZ - 1.6; z >= endZ + 1; z -= 2.4) {
            positions.push(
                centerX - 3.06,
                surfaceY + 0.029,
                z,
                centerX + 3.06,
                surfaceY + 0.029,
                z
            );
        }

        return new THREE.BufferGeometry().setAttribute(
            'position',
            new THREE.Float32BufferAttribute(positions, 3)
        );
    }, [centerX, endZ, startZ, surfaceY]);
    const floorWearGeometry = useMemo(() => {
        const positions = WEAR_TEMPLATE
            .filter(([, distance]) => distance < length - 1)
            .flatMap(([startX, startDistance, endX, endDistance]) => ([
                centerX + startX,
                surfaceY + 0.043,
                startZ - startDistance,
                centerX + endX,
                surfaceY + 0.043,
                startZ - endDistance
            ]));

        return new THREE.BufferGeometry().setAttribute(
            'position',
            new THREE.Float32BufferAttribute(positions, 3)
        );
    }, [centerX, length, startZ, surfaceY]);

    useEffect(() => {
        return () => {
            floorSeamGeometry.dispose();
            floorWearGeometry.dispose();
        };
    }, [floorSeamGeometry, floorWearGeometry]);

    return (
        <group name="shared-line-art-carriage-floor">
            <mesh position={[centerX, floorCenterY, centerZ]}>
                <boxGeometry args={[FLOOR_WIDTH, FLOOR_HEIGHT, length]} />
                <Material value={materials.floorBase} />
                <Edges color={INK_GRAY} threshold={15} />
            </mesh>
            <mesh
                name="carriage-floor-pattern"
                position={[centerX, surfaceY + 0.026, centerZ]}
                rotation={[-Math.PI / 2, 0, 0]}
            >
                <planeGeometry args={[6.12, length - 1]} />
                <Material value={materials.floorPattern} />
            </mesh>
            <lineSegments geometry={floorSeamGeometry}>
                <lineBasicMaterial color={INK_GRAY} transparent opacity={0.46} toneMapped={false} />
            </lineSegments>
            {!lowDetail && (
                <lineSegments geometry={floorWearGeometry}>
                    <lineBasicMaterial color={INK_BLACK} transparent opacity={0.3} toneMapped={false} />
                </lineSegments>
            )}
        </group>
    );
};

export default LineArtCarriageFloor;
