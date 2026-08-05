import { useCallback, useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { DISABLED_RAYCAST } from './FurnishingInstanceBatch.jsx';

const AtlasInstanceBatch = ({
    items,
    geometry,
    material,
    interactive = false,
    colorOnHover = false,
    onSelect,
    onPointerOver,
    onPointerOut
}) => {
    const meshRef = useRef();
    const animationFrameRef = useRef(null);
    const colorTargets = useMemo(() => new Float32Array(items.length), [items.length]);
    const instanceGeometry = useMemo(() => {
        const next = geometry.clone();
        next.setAttribute('instanceAtlasRect', new THREE.InstancedBufferAttribute(
            new Float32Array(items.flatMap(({ atlasRect }) => atlasRect)),
            4
        ));
        if (colorOnHover) {
            next.setAttribute('instanceColorMix', new THREE.InstancedBufferAttribute(
                new Float32Array(items.length),
                1
            ));
        }
        return next;
    }, [colorOnHover, geometry, items]);
    const matrices = useMemo(() => items.map((item) => new THREE.Matrix4().compose(
        new THREE.Vector3(...item.position),
        new THREE.Quaternion().setFromEuler(new THREE.Euler(...item.rotation)),
        new THREE.Vector3(...item.scale)
    )), [items]);
    const animateColor = useCallback(function animate() {
        animationFrameRef.current = null;
        const attribute = instanceGeometry.getAttribute('instanceColorMix');
        if (!attribute) return;
        let needsAnotherFrame = false;
        for (let index = 0; index < items.length; index += 1) {
            const current = attribute.getX(index);
            const difference = colorTargets[index] - current;
            const next = Math.abs(difference) < 0.012
                ? colorTargets[index]
                : current + (difference * 0.065);
            attribute.setX(index, next);
            if (next !== colorTargets[index]) needsAnotherFrame = true;
        }
        attribute.needsUpdate = true;
        if (needsAnotherFrame) {
            animationFrameRef.current = requestAnimationFrame(animate);
        }
    }, [colorTargets, instanceGeometry, items.length]);
    const setColorTarget = (event, target) => {
        if (!colorOnHover || event.instanceId === undefined) return;
        colorTargets[event.instanceId] = target;
        if (animationFrameRef.current === null) {
            animationFrameRef.current = requestAnimationFrame(animateColor);
        }
    };

    useEffect(() => () => {
        if (animationFrameRef.current !== null) {
            cancelAnimationFrame(animationFrameRef.current);
            animationFrameRef.current = null;
        }
        instanceGeometry.dispose();
    }, [instanceGeometry]);
    useLayoutEffect(() => {
        matrices.forEach((matrix, index) => meshRef.current?.setMatrixAt(index, matrix));
        if (meshRef.current) meshRef.current.instanceMatrix.needsUpdate = true;
    }, [matrices]);

    if (items.length === 0) return null;
    return (
        <instancedMesh
            ref={meshRef}
            args={[instanceGeometry, material, items.length]}
            raycast={interactive || colorOnHover ? undefined : DISABLED_RAYCAST}
            onClick={interactive ? (event) => onSelect?.(items[event.instanceId], event) : undefined}
            onPointerOver={interactive || colorOnHover ? (event) => {
                setColorTarget(event, 1);
                onPointerOver?.(event);
            } : undefined}
            onPointerOut={interactive || colorOnHover ? (event) => {
                setColorTarget(event, 0);
                onPointerOut?.(event);
            } : undefined}
        />
    );
};

export default AtlasInstanceBatch;
