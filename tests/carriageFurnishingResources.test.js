import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';

import {
    createCarriageFurnishingResources,
    disposeCarriageFurnishingResources
} from '../src/components/canvas/train/carriageFurnishingResources.js';

test('creates one shared primitive and material set', () => {
    const resources = createCarriageFurnishingResources();
    assert.equal(resources.geometries.box instanceof THREE.BoxGeometry, true);
    assert.equal(resources.geometries.cylinder instanceof THREE.CylinderGeometry, true);
    assert.equal(resources.geometries.torus instanceof THREE.TorusGeometry, true);
    assert.equal(resources.materials.paper instanceof THREE.MeshBasicMaterial, true);
    assert.equal(resources.materials.outline.wireframe, true);
    disposeCarriageFurnishingResources(resources);
});

test('disposes every owned geometry and material exactly once', () => {
    const resources = createCarriageFurnishingResources();
    const owned = [
        ...Object.values(resources.geometries),
        ...Object.values(resources.materials)
    ];
    const calls = new Map(owned.map((resource) => [resource, 0]));
    owned.forEach((resource) => {
        resource.dispose = () => calls.set(resource, calls.get(resource) + 1);
    });

    disposeCarriageFurnishingResources(resources);
    owned.forEach((resource) => assert.equal(calls.get(resource), 1));
});
