import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';

import FurnishingInstanceBatch from './FurnishingInstanceBatch';

const toPrimitive = (item) => ({
    ...item,
    geometry: 'box'
});

const expandFixture = (item) => {
    if (item.kind !== 'rack') return [item];
    const inward = item.side === 'left' ? 0.28 : -0.28;
    const supportZ = item.scale[2] * 0.42;
    return [
        item,
        {
            ...item,
            id: `${item.id}-rail`,
            position: [item.position[0] + inward, item.position[1] + 0.18, item.position[2]],
            scale: [0.08, 0.08, item.scale[2]]
        },
        {
            ...item,
            id: `${item.id}-support-a`,
            position: [item.position[0] + (inward * 0.5), item.position[1] + 0.08, item.position[2] - supportZ],
            scale: [0.08, 0.34, 0.08]
        },
        {
            ...item,
            id: `${item.id}-support-b`,
            position: [item.position[0] + (inward * 0.5), item.position[1] + 0.08, item.position[2] + supportZ],
            scale: [0.08, 0.34, 0.08]
        }
    ];
};

const StrapRow = ({ rootRef, placement, resources, lowDetail }) => {
    const { stems, handles, lowItems } = useMemo(() => {
        const zValues = [-3, -1, 1, 3];
        const nextStems = zValues.map((z, index) => ({
            id: `${placement.id}-stem-${index}`,
            position: [0, -0.17, z],
            rotation: [0, 0, 0],
            scale: [0.035, 0.34, 0.035]
        }));
        const nextHandles = zValues.map((z, index) => ({
            id: `${placement.id}-handle-${index}`,
            position: [0, -0.38, z],
            rotation: [0, 0, 0],
            scale: [0.22, 0.28, 0.06]
        }));
        return {
            stems: nextStems,
            handles: nextHandles,
            lowItems: [...nextStems, ...nextHandles]
        };
    }, [placement.id]);

    return (
        <group ref={rootRef} position={placement.position}>
            {lowDetail ? (
                <FurnishingInstanceBatch
                    items={lowItems}
                    geometry={resources.geometries.box}
                    material={resources.materials.paperDark}
                />
            ) : (
                <>
                    <FurnishingInstanceBatch
                        items={stems}
                        geometry={resources.geometries.cylinder}
                        material={resources.materials.paperDark}
                    />
                    <FurnishingInstanceBatch
                        items={handles}
                        geometry={resources.geometries.torus}
                        material={resources.materials.paper}
                    />
                </>
            )}
        </group>
    );
};

const SharedCarriageFixtures = ({ placements, resources, lowDetail }) => {
    const leftStrapRef = useRef();
    const rightStrapRef = useRef();
    const strapRows = placements.filter((item) => item.kind === 'strap-row');
    const primitives = useMemo(
        () => placements
            .filter((item) => item.kind !== 'strap-row')
            .flatMap(expandFixture)
            .map(toPrimitive),
        [placements]
    );
    const boxes = primitives.filter((item) => item.geometry === 'box');

    useFrame(({ clock }, delta) => {
        if (lowDetail) return;
        const blend = Math.min(1, delta * 8);
        const time = clock.getElapsedTime();
        if (leftStrapRef.current) {
            leftStrapRef.current.rotation.x += (
                (Math.sin(time * 0.72) * 0.012) - leftStrapRef.current.rotation.x
            ) * blend;
        }
        if (rightStrapRef.current) {
            rightStrapRef.current.rotation.x += (
                (Math.sin((time * 0.72) + 1.4) * 0.012) - rightStrapRef.current.rotation.x
            ) * blend;
        }
    });

    return (
        <group name="shared-carriage-fixtures">
            <FurnishingInstanceBatch
                items={boxes}
                geometry={resources.geometries.box}
                material={resources.materials.paper}
                outlineMaterial={resources.materials.outline}
            />
            {strapRows[0] && (
                <StrapRow
                    rootRef={leftStrapRef}
                    placement={strapRows[0]}
                    resources={resources}
                    lowDetail={lowDetail}
                />
            )}
            {strapRows[1] && (
                <StrapRow
                    rootRef={rightStrapRef}
                    placement={strapRows[1]}
                    resources={resources}
                    lowDetail={lowDetail}
                />
            )}
        </group>
    );
};

export default SharedCarriageFixtures;
