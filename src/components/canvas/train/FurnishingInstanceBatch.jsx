import { useLayoutEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';

export const DISABLED_RAYCAST = () => null;

const FurnishingInstanceBatch = ({
    items,
    geometry,
    material,
    outlineMaterial
}) => {
    const fillRef = useRef();
    const outlineRef = useRef();
    const matrices = useMemo(() => items.map((item) => {
        const matrix = new THREE.Matrix4();
        const position = new THREE.Vector3(...item.position);
        const quaternion = new THREE.Quaternion().setFromEuler(
            new THREE.Euler(...item.rotation)
        );
        const scale = new THREE.Vector3(...item.scale);
        return matrix.compose(position, quaternion, scale);
    }), [items]);

    useLayoutEffect(() => {
        matrices.forEach((matrix, index) => {
            fillRef.current?.setMatrixAt(index, matrix);
            outlineRef.current?.setMatrixAt(index, matrix);
        });
        if (fillRef.current) fillRef.current.instanceMatrix.needsUpdate = true;
        if (outlineRef.current) outlineRef.current.instanceMatrix.needsUpdate = true;
    }, [matrices]);

    if (items.length === 0) return null;

    return (
        <>
            <instancedMesh
                ref={fillRef}
                args={[geometry, material, items.length]}
                raycast={DISABLED_RAYCAST}
            />
            {outlineMaterial && (
                <instancedMesh
                    ref={outlineRef}
                    args={[geometry, outlineMaterial, items.length]}
                    raycast={DISABLED_RAYCAST}
                />
            )}
        </>
    );
};

export default FurnishingInstanceBatch;
