import * as THREE from 'three';
import { TRAIN_INTERIOR_STYLE } from '../train/trainInteriorStyle';
import { PORTFOLIO_PROFILE } from '../../../config/portfolioContent';

// Shared by the formal station entry and the isolated visual reference page.

export const PAPER_WHITE = '#f3f2ed';
export const PAPER_SHADE = '#deddd7';
export const INK_BLACK = '#171717';
export const INK_GRAY = '#6f706e';

const createCanvas = (size = 512) => {
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    return canvas;
};

const makeTexture = (canvas, { repeat = [1, 1], colorSpace = false } = {}) => {
    const texture = new THREE.CanvasTexture(canvas);
    texture.wrapS = THREE.RepeatWrapping;
    texture.wrapT = THREE.RepeatWrapping;
    texture.repeat.set(...repeat);
    texture.anisotropy = 4;
    if (colorSpace) texture.colorSpace = THREE.SRGBColorSpace;
    texture.needsUpdate = true;
    return texture;
};

const seededNoise = (seed) => {
    let state = seed >>> 0;
    return () => {
        state = ((state * 1664525) + 1013904223) >>> 0;
        return state / 4294967296;
    };
};

const createPaperTexture = () => {
    const canvas = createCanvas();
    const context = canvas.getContext('2d');
    const random = seededNoise(701);

    context.fillStyle = PAPER_WHITE;
    context.fillRect(0, 0, canvas.width, canvas.height);

    for (let index = 0; index < 900; index += 1) {
        const alpha = 0.015 + (random() * 0.035);
        const light = random() > 0.5 ? 35 : 145;
        context.fillStyle = `rgba(${light}, ${light}, ${light}, ${alpha})`;
        context.fillRect(
            random() * canvas.width,
            random() * canvas.height,
            0.4 + (random() * 1.8),
            0.4 + (random() * 1.2)
        );
    }

    context.lineWidth = 0.45;
    for (let y = 8; y < canvas.height; y += 17) {
        context.strokeStyle = 'rgba(35, 35, 35, 0.025)';
        context.beginPath();
        context.moveTo(0, y + ((y % 3) * 0.4));
        context.lineTo(canvas.width, y);
        context.stroke();
    }

    return makeTexture(canvas, { repeat: [4, 5], colorSpace: true });
};

const createHatchTexture = () => {
    const canvas = createCanvas(256);
    const context = canvas.getContext('2d');
    context.clearRect(0, 0, canvas.width, canvas.height);
    context.strokeStyle = 'rgba(24, 24, 24, 0.24)';
    context.lineWidth = 1;

    for (let offset = -256; offset < 512; offset += 14) {
        context.beginPath();
        context.moveTo(offset, 256);
        context.lineTo(offset + 256, 0);
        context.stroke();
    }

    context.strokeStyle = 'rgba(24, 24, 24, 0.07)';
    for (let offset = -256; offset < 512; offset += 32) {
        context.beginPath();
        context.moveTo(offset, 0);
        context.lineTo(offset + 256, 256);
        context.stroke();
    }

    return makeTexture(canvas, { repeat: [3, 8] });
};

const createCarriageFloorTexture = () => {
    const canvas = createCanvas();
    const context = canvas.getContext('2d');
    const random = seededNoise(1907);

    context.clearRect(0, 0, canvas.width, canvas.height);
    context.lineCap = 'round';

    context.strokeStyle = 'rgba(210, 210, 210, 0.34)';
    context.lineWidth = 0.8;
    for (let index = 0; index < 32; index += 1) {
        const x = random() * canvas.width;
        const y = random() * canvas.height;
        const drift = (random() - 0.5) * 8;
        const length = 18 + (random() * 72);
        context.beginPath();
        context.moveTo(x, y);
        context.lineTo(x + drift, Math.min(canvas.height, y + length));
        context.stroke();
    }

    context.strokeStyle = 'rgba(185, 185, 185, 0.28)';
    for (let index = 0; index < 8; index += 1) {
        const x = random() * canvas.width;
        const y = random() * canvas.height;
        context.beginPath();
        context.ellipse(
            x,
            y,
            4 + (random() * 15),
            1 + (random() * 4),
            random() * Math.PI,
            0,
            Math.PI * 2
        );
        context.stroke();
    }

    return makeTexture(canvas, { repeat: [1, 4] });
};

const createLabelTexture = ({ title, subtitle, footer, invert = false }) => {
    const canvas = createCanvas(512);
    const context = canvas.getContext('2d');
    context.fillStyle = invert ? INK_BLACK : PAPER_WHITE;
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.strokeStyle = invert ? PAPER_WHITE : INK_BLACK;
    context.lineWidth = 10;
    context.strokeRect(14, 14, 484, 484);
    context.fillStyle = invert ? PAPER_WHITE : INK_BLACK;
    context.textAlign = 'center';
    context.font = '700 52px monospace';
    context.fillText(title, 256, 196);
    context.font = '24px monospace';
    context.fillText(subtitle, 256, 252);
    context.font = '18px monospace';
    context.fillText(footer, 256, 430);
    return makeTexture(canvas, { colorSpace: true });
};

const createClockTexture = () => {
    const canvas = createCanvas(512);
    const context = canvas.getContext('2d');
    context.fillStyle = PAPER_WHITE;
    context.fillRect(0, 0, 512, 512);
    context.translate(256, 256);
    context.strokeStyle = INK_BLACK;
    context.fillStyle = INK_BLACK;
    context.lineWidth = 8;
    context.beginPath();
    context.arc(0, 0, 220, 0, Math.PI * 2);
    context.stroke();

    for (let index = 0; index < 60; index += 1) {
        const angle = (index / 60) * Math.PI * 2;
        const inner = index % 5 === 0 ? 174 : 192;
        context.lineWidth = index % 5 === 0 ? 6 : 2;
        context.beginPath();
        context.moveTo(Math.sin(angle) * inner, -Math.cos(angle) * inner);
        context.lineTo(Math.sin(angle) * 205, -Math.cos(angle) * 205);
        context.stroke();
    }

    return makeTexture(canvas, { colorSpace: true });
};

export const createLineArtFloorMaterials = () => {
    const floorPatternTexture = createCarriageFloorTexture();

    return {
        floorPatternTexture,
        floorBase: new THREE.MeshBasicMaterial({
            color: TRAIN_INTERIOR_STYLE.floor.base,
            toneMapped: false
        }),
        floorPattern: new THREE.MeshBasicMaterial({
            color: INK_BLACK,
            alphaMap: floorPatternTexture,
            transparent: true,
            opacity: 0.26,
            depthWrite: false,
            polygonOffset: true,
            polygonOffsetFactor: -1,
            side: THREE.DoubleSide,
            toneMapped: false
        }),
        ink: new THREE.MeshBasicMaterial({ color: INK_BLACK, toneMapped: false }),
        gray: new THREE.MeshBasicMaterial({ color: INK_GRAY, toneMapped: false })
    };
};

export const createLineArtMaterials = () => {
    const paperTexture = createPaperTexture();
    const hatchTexture = createHatchTexture();
    const floorMaterials = createLineArtFloorMaterials();

    return {
        paperTexture,
        hatchTexture,
        ...floorMaterials,
        stationSignTexture: createLabelTexture({
            title: 'NEXT STATION',
            subtitle: 'YOUR JOURNEY STARTS HERE',
            footer: 'DEP  10:00',
            invert: true
        }),
        trainLabelTexture: createLabelTexture({
            title: PORTFOLIO_PROFILE.brand,
            subtitle: PORTFOLIO_PROFILE.trainServiceName,
            footer: 'CAR 01'
        }),
        clockTexture: createClockTexture(),
        paper: new THREE.MeshStandardMaterial({
            color: PAPER_WHITE,
            map: paperTexture,
            roughness: 1,
            metalness: 0,
            toneMapped: false
        }),
        shade: new THREE.MeshStandardMaterial({
            color: PAPER_SHADE,
            roughness: 0.98,
            metalness: 0,
            toneMapped: false
        }),
        hatch: new THREE.MeshBasicMaterial({
            color: INK_GRAY,
            alphaMap: hatchTexture,
            transparent: true,
            opacity: 0.42,
            depthWrite: false,
            side: THREE.DoubleSide,
            toneMapped: false
        }),
        glass: new THREE.MeshStandardMaterial({
            color: '#ecece8',
            transparent: true,
            opacity: 0.48,
            roughness: 0.35,
            metalness: 0,
            toneMapped: false
        })
    };
};

export const disposeLineArtMaterials = (materials) => {
    const disposed = new Set();
    Object.values(materials).forEach((resource) => {
        if (!resource?.dispose || disposed.has(resource)) return;
        resource.dispose();
        disposed.add(resource);
    });
};
