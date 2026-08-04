import * as THREE from 'three';

import { TRAIN_WINDOW_TRAVEL_PERIOD } from '../../../utils/trainWindowMotion.js';
import { TRAIN_INTERIOR_STYLE } from './trainInteriorStyle.js';

export const TRAIN_WINDOW_VERTEX_SHADER = `
varying vec2 vWindowUv;
varying float vWindowSeed;
varying float vWindowSide;

void main() {
    vWindowUv = uv;
    vec3 worldOrigin = (modelMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz;
    vec3 worldNormal = normalize(mat3(modelMatrix) * vec3(0.0, 0.0, 1.0));
    vWindowSeed = floor(
        abs(worldOrigin.z) * 17.0
        + (worldNormal.x > 0.0 ? 43.0 : 7.0)
    );
    vWindowSide = worldNormal.x >= 0.0 ? 1.0 : -1.0;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

export const TRAIN_WINDOW_FRAGMENT_SHADER = `
uniform vec3 uFogColor;
uniform vec3 uTunnelColor;
uniform vec3 uStructureColor;
uniform vec3 uLightColor;
uniform float uSpeed;
uniform float uNearTravel;
uniform float uMidTravel;
uniform float uFarTravel;
uniform float uCurveDrift;
uniform float uStationBlend;
uniform float uTravelPeriod;

varying vec2 vWindowUv;
varying float vWindowSeed;
varying float vWindowSide;

float hash11(float value) {
    return fract(sin(value * 127.1) * 43758.5453123);
}

float periodicHash(float cellIndex, float salt) {
    float wrappedCell = mod(cellIndex, uTravelPeriod);
    if (wrappedCell < 0.0) wrappedCell += uTravelPeriod;
    return hash11(wrappedCell + (vWindowSeed * 19.19) + salt);
}

float roundedRectDistance(vec2 point, vec2 halfSize, float radius) {
    vec2 distanceToEdge = abs(point) - halfSize + radius;
    return length(max(distanceToEdge, 0.0))
        + min(max(distanceToEdge.x, distanceToEdge.y), 0.0)
        - radius;
}

float lineMask(float coordinate, float width) {
    return 1.0 - smoothstep(
        width,
        width + 0.012,
        abs(fract(coordinate) - 0.5)
    );
}

float boxMask(vec2 point, vec2 halfSize) {
    vec2 outside = abs(point) - halfSize;
    return 1.0 - step(0.0, max(outside.x, outside.y));
}

vec3 renderFarLayer(vec2 uv, float travel) {
    float cellCoordinate = (uv.x * 4.0) + travel + (vWindowSeed * 0.017);
    float cellIndex = floor(cellCoordinate);
    float localX = fract(cellCoordinate);
    float height = 0.13 + (periodicHash(cellIndex, 2.0) * 0.24);
    float width = 0.18 + (periodicHash(cellIndex, 8.0) * 0.3);
    float silhouette = (1.0 - smoothstep(height, height + 0.025, uv.y))
        * (1.0 - smoothstep(width, width + 0.05, abs(localX - 0.5)));
    float fog = 0.52 + (smoothstep(0.0, 1.0, uv.y) * 0.28);
    vec3 color = mix(uTunnelColor, uFogColor, fog);
    color = mix(color, uStructureColor, silhouette * 0.38);

    float lightChance = step(0.86, periodicHash(cellIndex, 13.0));
    float lightX = 1.0 - smoothstep(0.025, 0.085, abs(localX - 0.5));
    float lightY = 1.0 - smoothstep(0.025, 0.06, abs(uv.y - 0.68));
    color = mix(color, uLightColor, lightChance * lightX * lightY * 0.72);
    return color;
}

vec4 renderMidLayer(vec2 uv, float travel) {
    float rowCoordinate = uv.y * 7.0;
    float rowIndex = floor(rowCoordinate);
    float rowOffset = mod(rowIndex, 2.0) * 0.5;
    float brickX = (uv.x * 11.0) + travel + rowOffset + (vWindowSeed * 0.031);
    float brickCell = floor(brickX);
    float verticalJoint = lineMask(brickX, 0.035);
    float horizontalJoint = lineMask(rowCoordinate, 0.032);
    float mortar = max(verticalJoint, horizontalJoint);

    float archCoordinate = (uv.x * 2.2) + (travel * 0.24) + (vWindowSeed * 0.01);
    float archCell = floor(archCoordinate);
    vec2 archPoint = vec2((fract(archCoordinate) - 0.5) * 1.65, uv.y - 0.18);
    float archLine = 1.0 - smoothstep(
        0.018,
        0.045,
        abs(length(archPoint) - 0.5)
    );
    archLine *= step(0.18, uv.y) * step(0.72, uv.y);
    archLine *= 0.62 + (periodicHash(archCell, 23.0) * 0.22);

    float pipeOffset = periodicHash(brickCell + rowIndex, 31.0) * 0.2;
    float pipe = lineMask((uv.y * 5.0) + pipeOffset, 0.024) * 0.42;
    float structure = clamp(max(mortar * 0.46, max(archLine, pipe)), 0.0, 1.0);
    vec3 color = mix(uTunnelColor, uStructureColor, 0.72);
    return vec4(color, structure);
}

vec4 renderNearLayer(vec2 uv, float travel) {
    float cellCoordinate = (uv.x * 5.5) + travel + (vWindowSeed * 0.023);
    float cellIndex = floor(cellCoordinate);
    float localX = fract(cellCoordinate);
    float variation = periodicHash(cellIndex, 41.0);
    float postWidth = 0.045 + (variation * 0.09);
    float post = 1.0 - smoothstep(
        postWidth,
        postWidth + 0.025,
        abs(localX - 0.5)
    );

    float cableOffset = 0.17 + (periodicHash(cellIndex, 47.0) * 0.22);
    float cablePole = 1.0 - smoothstep(
        0.012,
        0.025,
        abs(localX - cableOffset)
    );
    cablePole *= step(0.18, periodicHash(cellIndex, 53.0));

    float signChance = step(0.82, periodicHash(cellIndex, 59.0));
    float sign = boxMask(
        vec2(localX - 0.72, uv.y - 0.54),
        vec2(0.13, 0.1)
    ) * signChance;
    float signInset = boxMask(
        vec2(localX - 0.72, uv.y - 0.54),
        vec2(0.09, 0.058)
    ) * signChance;

    float lightChance = step(0.76, periodicHash(cellIndex, 67.0));
    float lightX = 1.0 - smoothstep(0.035, 0.12, abs(localX - 0.5));
    float lightY = 1.0 - smoothstep(0.02, 0.055, abs(uv.y - 0.79));
    float passingLight = lightChance * lightX * lightY;

    float darkStructure = clamp(max(post, max(cablePole * 0.78, sign)), 0.0, 1.0);
    vec3 color = mix(uStructureColor, uLightColor, passingLight);
    color = mix(color, uFogColor, signInset * 0.78);
    return vec4(color, max(darkStructure, passingLight));
}

vec3 renderStationLayer(vec2 uv, float seed) {
    float course = lineMask((uv.y * 8.0) + (seed * 0.001), 0.026);
    float columnCoordinate = (uv.x * 4.0) + (seed * 0.013);
    float columnCell = floor(columnCoordinate);
    float columnWidth = 0.07 + (periodicHash(columnCell, 73.0) * 0.055);
    float column = 1.0 - smoothstep(
        columnWidth,
        columnWidth + 0.025,
        abs(fract(columnCoordinate) - 0.5)
    );
    float ceilingLight = lineMask((uv.x * 4.0) + (seed * 0.007), 0.065)
        * (1.0 - smoothstep(0.04, 0.09, abs(uv.y - 0.82)));
    vec3 color = mix(uTunnelColor, uFogColor, 0.64);
    color = mix(color, uStructureColor, max(course * 0.34, column * 0.68));
    return mix(color, uLightColor, ceilingLight * 0.62);
}

vec4 renderStaticGlass(vec2 uv, float seed) {
    vec2 dirtCell = floor(uv * vec2(37.0, 13.0));
    float dirtHash = hash11(
        dirtCell.x + (dirtCell.y * 47.0) + (seed * 3.17)
    );
    float dirt = step(0.91, dirtHash) * 0.075;
    float scratchColumn = floor((uv.x * 71.0) + (seed * 0.11));
    float scratchChance = step(0.965, hash11(scratchColumn + seed));
    float scratch = lineMask((uv.x * 71.0) + (seed * 0.11), 0.012)
        * scratchChance
        * smoothstep(0.08, 0.23, uv.y)
        * (1.0 - smoothstep(0.76, 0.94, uv.y));
    float edge = smoothstep(
        0.5,
        0.22,
        max(abs(uv.x - 0.5), abs(uv.y - 0.5))
    );
    float opacity = clamp(dirt + (scratch * 0.12) + ((1.0 - edge) * 0.1), 0.0, 0.16);
    return vec4(mix(uStructureColor, uLightColor, 0.42), opacity);
}

float renderDynamicGlassHighlight(vec2 uv, float travel) {
    float lightCoordinate = (uv.x * 3.0) + travel + (vWindowSeed * 0.019);
    float cellIndex = floor(lightCoordinate);
    float chance = step(0.82, periodicHash(cellIndex, 83.0));
    float band = 1.0 - smoothstep(
        0.045,
        0.17,
        abs(fract(lightCoordinate) - 0.5)
    );
    float verticalFade = smoothstep(0.08, 0.45, uv.y)
        * (1.0 - smoothstep(0.64, 0.96, uv.y));
    return chance * band * verticalFade * uSpeed;
}

void main() {
    vec2 centeredUv = vWindowUv - 0.5;
    float windowDistance = roundedRectDistance(
        centeredUv,
        vec2(0.485, 0.465),
        0.055
    );
    if (windowDistance > 0.0) discard;
    float insideEdge = smoothstep(0.0, 0.035, -windowDistance);

    float travelDirection = vWindowSide;
    vec2 farUv = vWindowUv + vec2(
        travelDirection * uFarTravel,
        uCurveDrift * 0.22
    );
    vec2 midUv = vWindowUv + vec2(
        travelDirection * uMidTravel,
        uCurveDrift * 0.56
    );
    vec2 nearUv = vWindowUv + vec2(
        travelDirection * uNearTravel,
        uCurveDrift
    );

    vec3 color = renderFarLayer(farUv, travelDirection * uFarTravel);

#if TRAIN_WINDOW_LOW_DETAIL == 0
    vec4 middle = renderMidLayer(midUv, travelDirection * uMidTravel);
    color = mix(color, middle.rgb, middle.a * 0.72);
#endif

    vec4 nearLayer = renderNearLayer(nearUv, travelDirection * uNearTravel);
    color = mix(color, nearLayer.rgb, nearLayer.a * 0.92);

    vec3 station = renderStationLayer(vWindowUv, vWindowSeed);
    color = mix(color, station, uStationBlend);
    color = mix(uStructureColor, color, 0.72 + (insideEdge * 0.28));

    vec4 glass = renderStaticGlass(vWindowUv, vWindowSeed);
    color = mix(color, glass.rgb, glass.a);

#if TRAIN_WINDOW_LOW_DETAIL == 0
    float highlight = renderDynamicGlassHighlight(
        vWindowUv,
        travelDirection * uNearTravel
    );
    color = mix(color, uLightColor, highlight * 0.08);
#endif

    gl_FragColor = vec4(color, 1.0);
}
`;

export const createTrainWindowMaterial = ({ lowDetail = false } = {}) => {
    const material = new THREE.ShaderMaterial({
        defines: {
            TRAIN_WINDOW_LOW_DETAIL: lowDetail ? 1 : 0
        },
        uniforms: {
            uFogColor: { value: new THREE.Color(TRAIN_INTERIOR_STYLE.window.fog) },
            uTunnelColor: { value: new THREE.Color(TRAIN_INTERIOR_STYLE.window.tunnel) },
            uStructureColor: { value: new THREE.Color(TRAIN_INTERIOR_STYLE.window.structure) },
            uLightColor: { value: new THREE.Color(TRAIN_INTERIOR_STYLE.window.light) },
            uSpeed: { value: 0 },
            uNearTravel: { value: 0 },
            uMidTravel: { value: 0 },
            uFarTravel: { value: 0 },
            uCurveDrift: { value: 0 },
            uStationBlend: { value: 0 },
            uTravelPeriod: { value: TRAIN_WINDOW_TRAVEL_PERIOD }
        },
        vertexShader: TRAIN_WINDOW_VERTEX_SHADER,
        fragmentShader: TRAIN_WINDOW_FRAGMENT_SHADER,
        side: THREE.DoubleSide,
        depthWrite: true,
        depthTest: true,
        transparent: false
    });

    material.toneMapped = false;
    material.userData.layerCount = lowDetail ? 2 : 3;
    material.userData.dynamicGlassHighlight = !lowDetail;
    return material;
};

export const applyTrainWindowMotion = (material, state) => {
    material.uniforms.uSpeed.value = state.speed;
    material.uniforms.uNearTravel.value = state.nearTravel;
    material.uniforms.uMidTravel.value = state.midTravel;
    material.uniforms.uFarTravel.value = state.farTravel;
    material.uniforms.uCurveDrift.value = state.curveDrift;
    material.uniforms.uStationBlend.value = state.stationBlend;
};
