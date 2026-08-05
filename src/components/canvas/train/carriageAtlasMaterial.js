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

export const createPassengerAtlasMaterial = (texture) => new THREE.ShaderMaterial({
    uniforms: { atlas: { value: texture } },
    vertexShader: `
        attribute vec4 instanceAtlasRect;
        attribute float instanceColorMix;
        varying vec2 vAtlasUv;
        varying float vColorMix;
        void main() {
            vAtlasUv = instanceAtlasRect.xy + (uv * instanceAtlasRect.zw);
            vColorMix = instanceColorMix;
            gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0);
        }
    `,
    fragmentShader: `
        uniform sampler2D atlas;
        varying vec2 vAtlasUv;
        varying float vColorMix;
        void main() {
            vec4 sampled = texture2D(atlas, vAtlasUv);
            if (sampled.a < 0.08) discard;
            float luminance = dot(sampled.rgb, vec3(0.299, 0.587, 0.114));
            vec3 grayscale = vec3(0.16 + (pow(luminance, 0.7) * 0.8));
            gl_FragColor = vec4(mix(grayscale, sampled.rgb, vColorMix), sampled.a);
        }
    `,
    transparent: true,
    side: THREE.DoubleSide,
    depthWrite: true
});
