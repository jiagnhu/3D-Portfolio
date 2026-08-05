import { useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { DISABLED_RAYCAST } from './FurnishingInstanceBatch.jsx';

const AtlasInstanceBatch = ({
    items,
    geometry,
    material,
    interactive = false,
    onSelect,
    onPointerOver,
    onPointerOut
}) => {
    const meshRef = useRef();
    const instanceGeometry = useMemo(() => {
        const next = geometry.clone();
        next.setAttribute('instanceAtlasRect', new THREE.InstancedBufferAttribute(
            new Float32Array(items.flatMap(({ atlasRect }) => atlasRect)),
            4
        ));
        return next;
    }, [geometry, items]);
    const matrices = useMemo(() => items.map((item) => new THREE.Matrix4().compose(
        new THREE.Vector3(...item.position),
        new THREE.Quaternion().setFromEuler(new THREE.Euler(...item.rotation)),
        new THREE.Vector3(...item.scale)
    )), [items]);

    useEffect(() => () => instanceGeometry.dispose(), [instanceGeometry]);
    useLayoutEffect(() => {
        matrices.forEach((matrix, index) => meshRef.current?.setMatrixAt(index, matrix));
        if (meshRef.current) meshRef.current.instanceMatrix.needsUpdate = true;
    }, [matrices]);

    if (items.length === 0) return null;
    return (
        <instancedMesh
            ref={meshRef}
            args={[instanceGeometry, material, items.length]}
            raycast={interactive ? undefined : DISABLED_RAYCAST}
            onClick={interactive ? (event) => onSelect?.(items[event.instanceId], event) : undefined}
            onPointerOver={interactive ? onPointerOver : undefined}
            onPointerOut={interactive ? onPointerOut : undefined}
        />
    );
};

export default AtlasInstanceBatch;
