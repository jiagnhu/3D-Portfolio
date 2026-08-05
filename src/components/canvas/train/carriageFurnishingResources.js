import * as THREE from 'three';
import { TRAIN_LINE_COLORS } from './trainLineStyle.js';

export const createCarriageFurnishingResources = () => ({
    geometries: {
        box: new THREE.BoxGeometry(1, 1, 1),
        cylinder: new THREE.CylinderGeometry(0.5, 0.5, 1, 8),
        torus: new THREE.TorusGeometry(0.5, 0.09, 5, 12)
    },
    materials: {
        paper: new THREE.MeshBasicMaterial({ color: TRAIN_LINE_COLORS.paper }),
        paperDark: new THREE.MeshBasicMaterial({ color: TRAIN_LINE_COLORS.paperDark }),
        outline: new THREE.MeshBasicMaterial({
            color: TRAIN_LINE_COLORS.ink,
            wireframe: true
        })
    }
});

export const disposeCarriageFurnishingResources = (resources) => {
    Object.values(resources.geometries).forEach((geometry) => geometry.dispose());
    Object.values(resources.materials).forEach((material) => material.dispose());
};
