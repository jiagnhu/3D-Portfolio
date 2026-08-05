import { Text } from '@react-three/drei';
import FurnishingInstanceBatch, { DISABLED_RAYCAST } from './FurnishingInstanceBatch';
import { TRAIN_LINE_COLORS } from './trainLineStyle.js';

const CarriageThemeZone = ({ theme, resources, lowDetail }) => {
    if (!theme) return null;
    const parts = theme.parts ?? [];
    const visibleParts = lowDetail ? parts.slice(0, 1) : parts;

    return (
        <group
            name={`carriage-theme-${theme.kind}`}
            position={theme.placement.position}
            rotation={theme.placement.rotation}
        >
            <FurnishingInstanceBatch
                items={visibleParts}
                geometry={resources.geometries.box}
                material={resources.materials.paperDark}
                outlineMaterial={resources.materials.outline}
            />
            <Text
                position={[0, 0.95, 0.48]}
                fontSize={0.1}
                color={TRAIN_LINE_COLORS.ink}
                anchorX="center"
                font="/fonts/CabinSketch-Bold.ttf"
                raycast={DISABLED_RAYCAST}
            >
                {theme.label}
            </Text>
            {!lowDetail && (
                <Text
                    position={[0, 0.76, 0.48]}
                    fontSize={0.065}
                    color={TRAIN_LINE_COLORS.graphite}
                    anchorX="center"
                    font="/fonts/CabinSketch-Regular.ttf"
                    raycast={DISABLED_RAYCAST}
                >
                    {theme.detail}
                </Text>
            )}
        </group>
    );
};

export default CarriageThemeZone;
