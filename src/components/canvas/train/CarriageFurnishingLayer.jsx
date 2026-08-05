import { useMemo } from 'react';
import { getCarriageFurnishingConfig } from '../../../config/carriageFurnishingConfig.js';
import SharedCarriageFixtures from './SharedCarriageFixtures';
import PassengerTraces from './PassengerTraces';
import CarriageThemeZone from './CarriageThemeZone';

const CarriageFurnishingLayer = ({
    config,
    length,
    resources,
    lowDetail
}) => {
    const furnishing = useMemo(() => getCarriageFurnishingConfig(config, {
        length,
        lowDetail
    }), [config, length, lowDetail]);

    if (!resources) return null;

    return (
        <group name="carriage-furnishing-layer">
            <SharedCarriageFixtures
                placements={furnishing.shared}
                resources={resources}
                lowDetail={lowDetail}
            />
            <PassengerTraces
                placements={furnishing.traces}
                resources={resources}
            />
            <CarriageThemeZone
                theme={furnishing.theme}
                resources={resources}
                lowDetail={lowDetail}
            />
        </group>
    );
};

export default CarriageFurnishingLayer;
