import * as THREE from 'three';

const vertexShader = /* glsl */`
    varying vec2 vUv;

    void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
`;

const fragmentShader = /* glsl */`
    uniform sampler2D uWoodTexture;
    uniform vec3 uBaseColor;
    uniform float uReveal;

    varying vec2 vUv;

    void main() {
        vec3 woodDrawing = texture2D(uWoodTexture, vUv).rgb;
        float grain = dot(woodDrawing, vec3(0.299, 0.587, 0.114));
        vec3 woodDark = vec3(0.20, 0.075, 0.025);
        vec3 woodLight = vec3(0.72, 0.39, 0.16);
        vec3 woodColor = mix(woodDark, woodLight, smoothstep(0.05, 0.96, grain));
        float softHighlight = 0.045 * (1.0 - abs((vUv.x * 2.0) - 1.0));
        woodColor += softHighlight * smoothstep(0.35, 1.0, grain);

        gl_FragColor = vec4(mix(uBaseColor, woodColor, uReveal), 1.0);
    }
`;

export const createWoodRevealMaterial = (woodTexture, baseColor) => (
    new THREE.ShaderMaterial({
        name: 'train-side-door-wood-reveal',
        uniforms: {
            uWoodTexture: { value: woodTexture },
            uBaseColor: { value: new THREE.Color(baseColor) },
            uReveal: { value: 0 }
        },
        vertexShader,
        fragmentShader,
        toneMapped: false
    })
);

export const setWoodReveal = (materials, value) => {
    materials.forEach((material) => {
        material.uniforms.uReveal.value = value;
    });
};
