import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Edges } from '@react-three/drei';
import * as THREE from 'three';

import {
    createTrainWindowMotionState,
    stepTrainWindowMotion
} from '../../../utils/trainWindowMotion.js';
import {
    applyTrainWindowMotion,
    createTrainWindowMaterial
} from './trainWindowMaterial.js';
import { TRAIN_LINE_COLORS } from './trainLineStyle.js';

const CARRIAGE_WIDTH = 7;
const WINDOW_HEIGHT = 0.92;
const WINDOW_LENGTH = 4.7;
const WINDOW_FRAME_BARS = Object.freeze([
    { id: 'top', position: [0, 0.51, -0.02], scale: [4.96, 0.14, 0.08] },
    { id: 'bottom', position: [0, -0.51, -0.02], scale: [4.96, 0.14, 0.08] },
    { id: 'left', position: [-2.41, 0, -0.02], scale: [0.14, 0.92, 0.08] },
    { id: 'right', position: [2.41, 0, -0.02], scale: [0.14, 0.92, 0.08] }
]);

const getCarriageWindowPositions = ({ length, door }) => {
    const positions = [];
    const doorLocalZ = door
        ? door.relativeZ + (length / 2) + 2
        : Number.POSITIVE_INFINITY;

    for (let localZ = (length / 2) - 7; localZ > (-length / 2) + 5; localZ -= 9) {
        if (Math.abs(localZ - doorLocalZ) > 3.5) positions.push(localZ);
    }

    return positions;
};

const CarriageWindowView = ({
    length,
    door,
    movementFactor = 1,
    lowDetail = false
}) => {
    const motionRef = useRef(null);
    if (motionRef.current == null) {
        motionRef.current = createTrainWindowMotionState(movementFactor);
    }

    const windowPositions = useMemo(
        () => getCarriageWindowPositions({ length, door }),
        [door, length]
    );
    const geometry = useMemo(() => new THREE.PlaneGeometry(
        WINDOW_LENGTH,
        WINDOW_HEIGHT
    ), []);
    const frameGeometry = useMemo(
        () => new THREE.BoxGeometry(1, 1, 1),
        []
    );
    const material = useMemo(
        () => createTrainWindowMaterial({ lowDetail }),
        [lowDetail]
    );
    const frameMaterial = useMemo(
        () => new THREE.MeshBasicMaterial({ color: TRAIN_LINE_COLORS.paperDark }),
        []
    );

    useEffect(() => () => {
        geometry.dispose();
        frameGeometry.dispose();
        material.dispose();
        frameMaterial.dispose();
    }, [frameGeometry, frameMaterial, geometry, material]);

    useFrame(({ clock }, delta) => {
        const state = stepTrainWindowMotion(motionRef.current, {
            delta,
            elapsedTime: clock.getElapsedTime(),
            movementFactor
        });
        applyTrainWindowMotion(material, state);
    });

    return (
        <group name="carriage-window-views">
            {windowPositions.flatMap((localZ) => (
                [-1, 1].map((side) => (
                    <group
                        key={`window-${side}-${localZ}`}
                        position={[
                            side * ((CARRIAGE_WIDTH / 2) - 0.095),
                            0.12,
                            localZ
                        ]}
                        rotation={[0, side * Math.PI / 2, 0]}
                    >
                        <mesh geometry={geometry} material={material} />
                        {WINDOW_FRAME_BARS.map((bar) => (
                            <mesh
                                key={bar.id}
                                geometry={frameGeometry}
                                material={frameMaterial}
                                position={bar.position}
                                scale={bar.scale}
                            >
                                <Edges
                                    color={TRAIN_LINE_COLORS.graphite}
                                    threshold={15}
                                />
                            </mesh>
                        ))}
                    </group>
                ))
            ))}
        </group>
    );
};

export default CarriageWindowView;
