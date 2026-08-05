import { useMemo } from 'react';
import AtlasInstanceBatch from './AtlasInstanceBatch.jsx';
import { buildPassengerSprite } from './passengerGeometry.js';

const CarriagePassengerLayer = ({
    passengerConfig,
    resources,
    lowDetail,
    animatedPassengerRef
}) => {
    const staticSprites = useMemo(() => passengerConfig.staticCharacters.map((character) => (
        buildPassengerSprite(character)
    )), [passengerConfig.staticCharacters]);

    return (
        <group name="carriage-zodiac-passengers">
            <AtlasInstanceBatch
                items={staticSprites}
                geometry={resources.geometries.plane}
                material={resources.materials.zodiacPassengers}
                colorOnHover
            />
            {!lowDetail && passengerConfig.animatedCharacters.map((character) => (
                <group
                    key={character.id}
                    ref={animatedPassengerRef}
                    position={character.anchor.position}
                >
                    <AtlasInstanceBatch
                        items={[buildPassengerSprite(character, { local: true })]}
                        geometry={resources.geometries.plane}
                        material={resources.materials.zodiacPassengers}
                        colorOnHover
                    />
                </group>
            ))}
        </group>
    );
};

export default CarriagePassengerLayer;
