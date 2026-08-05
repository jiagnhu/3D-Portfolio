import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { getCarriageFurnishingConfig } from '../../../config/carriageFurnishingConfig.js';
import { getCarriagePassengerConfig } from '../../../config/carriagePassengerConfig.js';
import { getCarriageArtworkConfig } from '../../../config/carriageArtworkConfig.js';
import SharedCarriageFixtures from './SharedCarriageFixtures.jsx';
import PassengerTraces from './PassengerTraces.jsx';
import CarriageThemeZone from './CarriageThemeZone.jsx';
import CarriagePassengerLayer from './CarriagePassengerLayer.jsx';
import CarriageWallArtLayer from './CarriageWallArtLayer.jsx';

const CarriageFurnishingLayer = ({ config, length, resources, lowDetail }) => {
    const leftStrapRef = useRef();
    const rightStrapRef = useRef();
    const animatedPassengerRef = useRef();
    const furnishing = useMemo(() => getCarriageFurnishingConfig(config, {
        length,
        lowDetail
    }), [config, length, lowDetail]);
    const reservedPlacements = useMemo(() => [
        ...furnishing.shared,
        ...furnishing.traces,
        ...(furnishing.theme ? [furnishing.theme.placement] : [])
    ], [furnishing]);
    const passengers = useMemo(() => getCarriagePassengerConfig(config, {
        length,
        lowDetail,
        reservedPlacements: furnishing.traces,
        standingClearancePlacements: reservedPlacements
    }), [config, furnishing.traces, length, lowDetail, reservedPlacements]);
    const artwork = useMemo(() => getCarriageArtworkConfig(config, {
        length,
        lowDetail,
        reservedPlacements
    }), [config, length, lowDetail, reservedPlacements]);

    useFrame(({ clock }, delta) => {
        if (lowDetail) return;
        const blend = Math.min(1, delta * 8);
        const time = clock.getElapsedTime();
        if (leftStrapRef.current) {
            leftStrapRef.current.rotation.x += ((Math.sin(time * 0.72) * 0.012) - leftStrapRef.current.rotation.x) * blend;
        }
        if (rightStrapRef.current) {
            rightStrapRef.current.rotation.x += ((Math.sin((time * 0.72) + 1.4) * 0.012) - rightStrapRef.current.rotation.x) * blend;
        }
        if (animatedPassengerRef.current) {
            animatedPassengerRef.current.rotation.z = Math.sin((time * 0.6) + 0.8) * 0.008;
            animatedPassengerRef.current.scale.y = 1 + (Math.sin(time * 0.9) * 0.006);
        }
    });

    if (!resources) return null;

    return (
        <group name="carriage-furnishing-layer">
            <SharedCarriageFixtures
                placements={furnishing.shared}
                resources={resources}
                lowDetail={lowDetail}
                leftStrapRef={leftStrapRef}
                rightStrapRef={rightStrapRef}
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
            <CarriageWallArtLayer
                artworkConfig={artwork}
                resources={resources}
                segmentIndex={config.segmentIndex}
            />
            <CarriagePassengerLayer
                passengerConfig={passengers}
                resources={resources}
                lowDetail={lowDetail}
                animatedPassengerRef={animatedPassengerRef}
            />
        </group>
    );
};

export default CarriageFurnishingLayer;
