import { useMemo } from 'react';
import FurnishingInstanceBatch from './FurnishingInstanceBatch.jsx';
import AtlasInstanceBatch from './AtlasInstanceBatch.jsx';
import { buildPassengerBodyParts, buildPassengerHead } from './passengerGeometry.js';

const CarriagePassengerLayer = ({
    passengerConfig,
    resources,
    lowDetail,
    animatedPassengerRef
}) => {
    const staticBodies = useMemo(() => passengerConfig.staticCharacters.flatMap((character) => (
        buildPassengerBodyParts(character)
    )), [passengerConfig.staticCharacters]);
    const staticHeads = useMemo(() => passengerConfig.staticCharacters.map((character) => (
        buildPassengerHead(character)
    )), [passengerConfig.staticCharacters]);

    return (
        <group name="carriage-zodiac-passengers">
            <FurnishingInstanceBatch
                items={staticBodies}
                geometry={resources.geometries.box}
                material={lowDetail ? resources.materials.outline : resources.materials.paper}
                outlineMaterial={lowDetail ? undefined : resources.materials.outline}
            />
            <AtlasInstanceBatch
                items={staticHeads}
                geometry={resources.geometries.plane}
                material={resources.materials.zodiacHeads}
            />
            {!lowDetail && passengerConfig.animatedCharacters.map((character) => (
                <group
                    key={character.id}
                    ref={animatedPassengerRef}
                    position={character.anchor.position}
                >
                    <FurnishingInstanceBatch
                        items={buildPassengerBodyParts(character, { local: true })}
                        geometry={resources.geometries.box}
                        material={resources.materials.paper}
                        outlineMaterial={resources.materials.outline}
                    />
                    <AtlasInstanceBatch
                        items={[buildPassengerHead(character, { local: true })]}
                        geometry={resources.geometries.plane}
                        material={resources.materials.zodiacHeads}
                    />
                </group>
            ))}
        </group>
    );
};

export default CarriagePassengerLayer;
