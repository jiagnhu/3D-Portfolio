import * as THREE from 'three';
import { TRAIN_LINE_COLORS } from './trainLineStyle.js';
import {
    CARRIAGE_ARTWORK_ATLAS_PATH,
    ZODIAC_PASSENGER_ATLAS_PATH
} from '../../../config/carriageArtworkCatalog.js';
import {
    createCarriageAtlasMaterial,
    createPassengerAtlasMaterial
} from './carriageAtlasMaterial.js';

const loadManagedTexture = (url) => {
    const texture = typeof Image === 'undefined'
        ? new THREE.Texture()
        : new THREE.TextureLoader().load(url);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.minFilter = THREE.LinearMipmapLinearFilter;
    texture.magFilter = THREE.LinearFilter;
    texture.anisotropy = 8;
    return texture;
};

export const createCarriageFurnishingResources = () => {
    const textures = {
        artworkAtlas: loadManagedTexture(CARRIAGE_ARTWORK_ATLAS_PATH),
        zodiacPassengers: loadManagedTexture(ZODIAC_PASSENGER_ATLAS_PATH)
    };
    return {
        geometries: {
            box: new THREE.BoxGeometry(1, 1, 1),
            cylinder: new THREE.CylinderGeometry(0.5, 0.5, 1, 8),
            torus: new THREE.TorusGeometry(0.5, 0.09, 5, 12),
            plane: new THREE.PlaneGeometry(1, 1)
        },
        textures,
        materials: {
            paper: new THREE.MeshBasicMaterial({ color: TRAIN_LINE_COLORS.paper }),
            paperDark: new THREE.MeshBasicMaterial({ color: TRAIN_LINE_COLORS.paperDark }),
            outline: new THREE.MeshBasicMaterial({ color: TRAIN_LINE_COLORS.ink, wireframe: true }),
            artworkAtlas: createCarriageAtlasMaterial(textures.artworkAtlas),
            zodiacPassengers: createPassengerAtlasMaterial(textures.zodiacPassengers)
        }
    };
};

export const disposeCarriageFurnishingResources = (resources) => {
    Object.values(resources.geometries).forEach((geometry) => geometry.dispose());
    Object.values(resources.textures).forEach((texture) => texture.dispose());
    Object.values(resources.materials).forEach((material) => material.dispose());
};
