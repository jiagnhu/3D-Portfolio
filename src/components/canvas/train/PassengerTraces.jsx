import FurnishingInstanceBatch from './FurnishingInstanceBatch';

const PassengerTraces = ({ placements, resources }) => {
    return (
        <group name="passenger-traces">
            <FurnishingInstanceBatch
                items={placements}
                geometry={resources.geometries.box}
                material={resources.materials.paperDark}
                outlineMaterial={resources.materials.outline}
            />
        </group>
    );
};

export default PassengerTraces;
