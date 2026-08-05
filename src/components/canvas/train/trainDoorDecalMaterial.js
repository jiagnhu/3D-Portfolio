import * as THREE from 'three';

export const LIMINAL_DOOR_DECAL_PATH = '/textures/train/doors/liminal-door-decal.webp';

const vertexShader = /* glsl */`
    uniform vec4 uAtlasRect;

    varying vec2 vAtlasUv;

    void main() {
        vAtlasUv = uAtlasRect.xy + (uv * uAtlasRect.zw);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
`;

const fragmentShader = /* glsl */`
    uniform sampler2D uDecalTexture;
    uniform float uColorMix;

    varying vec2 vAtlasUv;

    void main() {
        vec4 sampled = texture2D(uDecalTexture, vAtlasUv);
        if (sampled.a < 0.05) discard;

        float luminance = dot(sampled.rgb, vec3(0.299, 0.587, 0.114));
        vec3 grayscale = vec3(0.12 + (pow(luminance, 0.72) * 0.82));
        gl_FragColor = vec4(mix(grayscale, sampled.rgb, uColorMix), sampled.a);
    }
`;

const createMaterial = (texture, atlasRect) => new THREE.ShaderMaterial({
    name: 'train-side-door-decal',
    uniforms: {
        uDecalTexture: { value: texture },
        uAtlasRect: { value: new THREE.Vector4(...atlasRect) },
        uColorMix: { value: 0 }
    },
    vertexShader,
    fragmentShader,
    transparent: true,
    depthWrite: false,
    toneMapped: false
});

export const createTrainDoorDecalMaterials = (texture, sideDirection) => {
    const mirrored = sideDirection < 0;
    const left = createMaterial(texture, mirrored
        ? [0.5, 0, 0.5, 1]
        : [0, 0, 0.5, 1]);
    const right = createMaterial(texture, mirrored
        ? [0, 0, 0.5, 1]
        : [0.5, 0, 0.5, 1]);

    return Object.freeze({
        left,
        right,
        all: Object.freeze([left, right])
    });
};

export const setTrainDoorDecalReveal = (materials, value) => {
    materials.forEach((material) => {
        material.uniforms.uColorMix.value = value;
    });
};
