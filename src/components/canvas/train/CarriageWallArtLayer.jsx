import { useEffect, useMemo } from 'react';
import { useScene } from '../../../context/SceneContext.jsx';
import FurnishingInstanceBatch from './FurnishingInstanceBatch.jsx';
import AtlasInstanceBatch from './AtlasInstanceBatch.jsx';

const fitArtwork = (aspectRatio) => {
    const width = Math.min(1.24, aspectRatio);
    return { width, height: width / aspectRatio };
};

const CarriageWallArtLayer = ({ artworkConfig, resources, segmentIndex }) => {
    const {
        openOverlay,
        registerTrainArtworkItems,
        unregisterTrainArtworkItems
    } = useScene();
    const frames = useMemo(() => artworkConfig.items.map((item) => {
        const { width, height } = fitArtwork(item.aspectRatio);
        return {
            id: `${item.placement.id}-frame`,
            position: item.placement.position,
            rotation: [0, 0, 0],
            scale: [0.1, height + 0.12, width + 0.12]
        };
    }), [artworkConfig.items]);
    const images = useMemo(() => artworkConfig.items.map((item) => {
        const { width, height } = fitArtwork(item.aspectRatio);
        const inward = item.placement.side === 'left' ? 0.065 : -0.065;
        return {
            ...item,
            position: [
                item.placement.position[0] + inward,
                item.placement.position[1],
                item.placement.position[2]
            ],
            rotation: [0, item.placement.side === 'left' ? Math.PI / 2 : -Math.PI / 2, 0],
            scale: [width, height, 1]
        };
    }), [artworkConfig.items]);
    const accessibleItems = useMemo(() => artworkConfig.items.map((item) => ({
        id: `${segmentIndex}-${item.id}`,
        label: item.title,
        artwork: {
            id: item.id,
            originalPath: item.originalPath,
            thumbnailPath: item.thumbnailPath,
            accessibleName: item.title
        }
    })), [artworkConfig.items, segmentIndex]);

    useEffect(() => {
        registerTrainArtworkItems(segmentIndex, accessibleItems);
        return () => unregisterTrainArtworkItems(segmentIndex);
    }, [accessibleItems, registerTrainArtworkItems, segmentIndex, unregisterTrainArtworkItems]);

    useEffect(() => () => {
        document.body.style.cursor = '';
    }, []);

    const selectArtwork = (item, event) => {
        event.stopPropagation();
        openOverlay({
            layout: 'carriage-artwork',
            artwork: {
                id: item.id,
                originalPath: item.originalPath,
                thumbnailPath: item.thumbnailPath,
                accessibleName: item.title
            }
        });
    };

    return (
        <group name={`carriage-wall-art-${segmentIndex}`}>
            <FurnishingInstanceBatch
                items={frames}
                geometry={resources.geometries.box}
                material={resources.materials.paperDark}
                outlineMaterial={resources.materials.outline}
            />
            <AtlasInstanceBatch
                items={images}
                geometry={resources.geometries.plane}
                material={resources.materials.artworkAtlas}
                interactive
                onSelect={selectArtwork}
                onPointerOver={(event) => {
                    event.stopPropagation();
                    document.body.style.cursor = 'pointer';
                }}
                onPointerOut={() => {
                    document.body.style.cursor = '';
                }}
            />
        </group>
    );
};

export default CarriageWallArtLayer;
