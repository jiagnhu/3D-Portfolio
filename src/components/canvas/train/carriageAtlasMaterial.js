import * as THREE from 'three';

export const createCarriageAtlasMaterial = (texture) => new THREE.ShaderMaterial({
    uniforms: { atlas: { value: texture } },
    vertexShader: `
        attribute vec4 instanceAtlasRect;
        varying vec2 vAtlasUv;
        void main() {
            vAtlasUv = instanceAtlasRect.xy + (uv * instanceAtlasRect.zw);
            gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0);
        }
    `,
    fragmentShader: `
        uniform sampler2D atlas;
        varying vec2 vAtlasUv;
        void main() {
            vec4 sampled = texture2D(atlas, vAtlasUv);
            if (sampled.a < 0.08) discard;
            gl_FragColor = sampled;
        }
    `,
    transparent: true,
    side: THREE.DoubleSide,
    depthWrite: true
});
