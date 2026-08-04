import * as THREE from 'three';

const SURFACE_DEFINITIONS = {
    wetConcrete: {
        base: '#3b4141', accent: '#1b2325', rust: '#5e3d27', repeat: [4, 24],
        roughness: 150, metalness: 24, normalStrength: 0.48
    },
    brick: {
        base: '#4d2f27', accent: '#251c19', rust: '#74503b', repeat: [4, 12],
        roughness: 220, metalness: 6, normalStrength: 0.8
    },
    blackSteel: {
        base: '#20282a', accent: '#080d0f', rust: '#70452d', repeat: [3, 18],
        roughness: 165, metalness: 205, normalStrength: 0.55
    },
    rustyMetal: {
        base: '#3c3933', accent: '#171817', rust: '#874b2d', repeat: [3, 12],
        roughness: 188, metalness: 175, normalStrength: 0.75
    },
    trainPaint: {
        base: '#253236', accent: '#101719', rust: '#6d3e29', repeat: [5, 20],
        roughness: 178, metalness: 140, normalStrength: 0.55
    },
    oxidizedCopper: {
        base: '#4c5547', accent: '#1f302b', rust: '#8d6540', repeat: [3, 10],
        roughness: 182, metalness: 165, normalStrength: 0.6
    },
    wood: {
        base: '#493122', accent: '#241a14', rust: '#745238', repeat: [2, 8],
        roughness: 205, metalness: 5, normalStrength: 0.42
    },
    leather: {
        base: '#3a271e', accent: '#1d1713', rust: '#674637', repeat: [2, 4],
        roughness: 190, metalness: 2, normalStrength: 0.32
    },
    dirtyGlass: {
        base: '#27383c', accent: '#11191b', rust: '#66513c', repeat: [2, 5],
        roughness: 105, metalness: 35, normalStrength: 0.18
    }
};

const createRandom = (seed = 71) => {
    let state = seed >>> 0;
    return () => {
        state = ((state * 1664525) + 1013904223) >>> 0;
        return state / 4294967296;
    };
};

const createCanvas = (size) => {
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    return canvas;
};

const configureTexture = (canvas, repeat, colorTexture = false) => {
    const texture = new THREE.CanvasTexture(canvas);
    texture.wrapS = THREE.RepeatWrapping;
    texture.wrapT = THREE.RepeatWrapping;
    texture.repeat.set(...repeat);
    texture.anisotropy = 4;
    texture.colorSpace = colorTexture ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    texture.needsUpdate = true;
    return texture;
};

const drawScratches = (context, size, random, color, count = 70) => {
    context.save();
    context.strokeStyle = color;
    context.lineWidth = Math.max(1, size / 450);
    for (let index = 0; index < count; index += 1) {
        const x = random() * size;
        const y = random() * size;
        const length = (0.015 + (random() * 0.16)) * size;
        context.globalAlpha = 0.08 + (random() * 0.2);
        context.beginPath();
        context.moveTo(x, y);
        context.lineTo(x + (random() > 0.5 ? length : -length), y + ((random() - 0.5) * 5));
        context.stroke();
    }
    context.restore();
};

const drawStains = (context, size, random, color, count = 28) => {
    context.save();
    for (let index = 0; index < count; index += 1) {
        const x = random() * size;
        const y = random() * size;
        const radius = (0.015 + (random() * 0.1)) * size;
        const gradient = context.createRadialGradient(x, y, 0, x, y, radius);
        gradient.addColorStop(0, color);
        gradient.addColorStop(1, 'rgba(0,0,0,0)');
        context.globalAlpha = 0.08 + (random() * 0.24);
        context.fillStyle = gradient;
        context.fillRect(x - radius, y - radius, radius * 2, radius * 2);
    }
    context.restore();
};

const drawBrickPattern = (context, size, random) => {
    const rows = 8;
    const brickHeight = size / rows;
    const brickWidth = size / 4;
    context.lineWidth = Math.max(2, size / 128);
    context.strokeStyle = '#191716';

    for (let row = 0; row < rows; row += 1) {
        const offset = row % 2 === 0 ? 0 : -(brickWidth / 2);
        for (let column = -1; column < 6; column += 1) {
            const x = offset + (column * brickWidth);
            const y = row * brickHeight;
            const lightness = Math.floor(38 + (random() * 18));
            context.fillStyle = `hsl(12 30% ${lightness}%)`;
            context.fillRect(x + 3, y + 3, brickWidth - 6, brickHeight - 6);
            context.strokeRect(x + 2, y + 2, brickWidth - 4, brickHeight - 4);
        }
    }
};

const drawSurfaceColor = (surface, size, seed) => {
    const canvas = createCanvas(size);
    const context = canvas.getContext('2d');
    const definition = SURFACE_DEFINITIONS[surface];
    const random = createRandom(seed);

    context.fillStyle = definition.base;
    context.fillRect(0, 0, size, size);

    if (surface === 'brick') {
        drawBrickPattern(context, size, random);
    } else if (surface === 'wood') {
        for (let index = 0; index < 58; index += 1) {
            context.strokeStyle = index % 4 === 0 ? definition.rust : definition.accent;
            context.globalAlpha = 0.08 + (random() * 0.24);
            context.lineWidth = 1 + (random() * 2);
            const y = random() * size;
            context.beginPath();
            context.moveTo(0, y);
            context.bezierCurveTo(size * 0.3, y + 8, size * 0.7, y - 8, size, y + 4);
            context.stroke();
        }
    } else {
        drawScratches(context, size, random, definition.accent, surface === 'dirtyGlass' ? 34 : 95);
    }

    drawStains(context, size, random, definition.rust, surface === 'dirtyGlass' ? 18 : 34);

    if (surface === 'wetConcrete' || surface === 'brick') {
        context.strokeStyle = '#121719';
        context.globalAlpha = 0.42;
        context.lineWidth = Math.max(1, size / 180);
        for (let crack = 0; crack < 9; crack += 1) {
            let x = random() * size;
            let y = random() * size;
            context.beginPath();
            context.moveTo(x, y);
            for (let point = 0; point < 5; point += 1) {
                x += (random() - 0.5) * size * 0.08;
                y += random() * size * 0.08;
                context.lineTo(x, y);
            }
            context.stroke();
        }
    }

    return canvas;
};

const drawScalarChannel = (surface, size, seed, baseValue, contrast = 34) => {
    const canvas = createCanvas(size);
    const context = canvas.getContext('2d');
    const random = createRandom(seed);
    context.fillStyle = `rgb(${baseValue},${baseValue},${baseValue})`;
    context.fillRect(0, 0, size, size);

    for (let index = 0; index < 650; index += 1) {
        const value = Math.max(0, Math.min(255, baseValue + ((random() - 0.5) * contrast)));
        const alpha = 0.08 + (random() * 0.18);
        context.fillStyle = `rgba(${value},${value},${value},${alpha})`;
        const radius = 1 + (random() * (surface === 'brick' ? 8 : 4));
        context.fillRect(random() * size, random() * size, radius, radius);
    }

    if (surface === 'brick') drawBrickPattern(context, size, random);
    drawScratches(context, size, random, 'rgba(25,25,25,0.45)', 70);
    return canvas;
};

const drawNormalChannel = (surface, size, seed) => {
    const canvas = createCanvas(size);
    const context = canvas.getContext('2d');
    const random = createRandom(seed);
    context.fillStyle = '#8080ff';
    context.fillRect(0, 0, size, size);
    drawScratches(context, size, random, 'rgba(96,150,225,0.7)', 110);

    if (surface === 'brick') {
        context.strokeStyle = '#6666d7';
        context.lineWidth = Math.max(3, size / 90);
        const rowHeight = size / 8;
        const brickWidth = size / 4;
        for (let row = 0; row < 8; row += 1) {
            context.beginPath();
            context.moveTo(0, row * rowHeight);
            context.lineTo(size, row * rowHeight);
            context.stroke();
            const offset = row % 2 ? brickWidth / 2 : 0;
            for (let x = offset; x < size; x += brickWidth) {
                context.beginPath();
                context.moveTo(x, row * rowHeight);
                context.lineTo(x, (row + 1) * rowHeight);
                context.stroke();
            }
        }
    }

    return canvas;
};

const createSurfaceTextureSet = (surface, size, seed) => {
    const definition = SURFACE_DEFINITIONS[surface];
    const colorMap = configureTexture(
        drawSurfaceColor(surface, size, seed),
        definition.repeat,
        true
    );
    const normalMap = configureTexture(
        drawNormalChannel(surface, size, seed + 1),
        definition.repeat
    );
    const roughnessMap = configureTexture(
        drawScalarChannel(surface, size, seed + 2, definition.roughness, 55),
        definition.repeat
    );
    const aoMap = configureTexture(
        drawScalarChannel(surface, size, seed + 3, 205, 80),
        definition.repeat
    );
    const metalnessMap = configureTexture(
        drawScalarChannel(surface, size, seed + 4, definition.metalness, 42),
        definition.repeat
    );

    return { colorMap, normalMap, roughnessMap, aoMap, metalnessMap };
};

const createPbrMaterial = (surface, size, seed, overrides = {}) => {
    const definition = SURFACE_DEFINITIONS[surface];
    const maps = createSurfaceTextureSet(surface, size, seed);
    const material = new THREE.MeshStandardMaterial({
        map: maps.colorMap,
        normalMap: maps.normalMap,
        roughnessMap: maps.roughnessMap,
        aoMap: maps.aoMap,
        metalnessMap: maps.metalnessMap,
        roughness: definition.roughness / 255,
        metalness: definition.metalness / 255,
        ...overrides
    });
    material.normalScale.setScalar(definition.normalStrength);
    return material;
};

const createTextTexture = ({ title, subtitle, accent = '#c08a48', size = 512 }) => {
    const canvas = createCanvas(size);
    const context = canvas.getContext('2d');
    context.fillStyle = '#0c1011';
    context.fillRect(0, 0, size, size);
    context.strokeStyle = accent;
    context.globalAlpha = 0.55;
    context.lineWidth = 5;
    context.strokeRect(18, 18, size - 36, size - 36);
    context.globalAlpha = 1;
    context.fillStyle = '#7e6a50';
    context.font = `600 ${Math.floor(size * 0.065)}px monospace`;
    context.fillText(subtitle, 48, size * 0.28);
    context.fillStyle = accent;
    context.font = `700 ${Math.floor(size * 0.12)}px monospace`;
    context.fillText(title, 48, size * 0.49);
    context.fillStyle = '#5f6d70';
    context.font = `${Math.floor(size * 0.042)}px monospace`;
    context.fillText('FINAL SERVICE · ACTIVE', 48, size * 0.68);
    context.fillText('23:47 / NORTHBOUND', 48, size * 0.78);
    return configureTexture(canvas, [1, 1], true);
};

const createClockTexture = (size = 512) => {
    const canvas = createCanvas(size);
    const context = canvas.getContext('2d');
    const center = size / 2;
    const radius = size * 0.45;
    context.fillStyle = '#b39a70';
    context.beginPath();
    context.arc(center, center, radius, 0, Math.PI * 2);
    context.fill();
    context.strokeStyle = '#2c241b';
    context.lineWidth = 7;
    context.stroke();
    for (let index = 0; index < 60; index += 1) {
        const angle = (index / 60) * Math.PI * 2;
        const inner = radius * (index % 5 === 0 ? 0.76 : 0.86);
        context.lineWidth = index % 5 === 0 ? 5 : 2;
        context.beginPath();
        context.moveTo(center + (Math.sin(angle) * inner), center - (Math.cos(angle) * inner));
        context.lineTo(center + (Math.sin(angle) * radius * 0.94), center - (Math.cos(angle) * radius * 0.94));
        context.stroke();
    }
    drawStains(context, size, createRandom(93), '#5a3b24', 22);
    return configureTexture(canvas, [1, 1], true);
};

const createRadialTexture = (inner, outer, size = 128) => {
    const canvas = createCanvas(size);
    const context = canvas.getContext('2d');
    const gradient = context.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
    gradient.addColorStop(0, inner);
    gradient.addColorStop(1, outer);
    context.fillStyle = gradient;
    context.fillRect(0, 0, size, size);
    return configureTexture(canvas, [1, 1], true);
};

export const createStationMaterials = (quality) => {
    const textureSize = quality.particles > 0 ? 512 : 256;
    const wetConcrete = createPbrMaterial('wetConcrete', textureSize, 11, {
        roughness: quality.wetReflections ? 0.34 : 0.78,
        metalness: quality.wetReflections ? 0.24 : 0.06
    });
    const brick = createPbrMaterial('brick', textureSize, 21);
    const blackSteel = createPbrMaterial('blackSteel', textureSize, 31);
    const rustyMetal = createPbrMaterial('rustyMetal', textureSize, 41);
    const trainPaint = createPbrMaterial('trainPaint', textureSize, 51);
    const oxidizedCopper = createPbrMaterial('oxidizedCopper', textureSize, 61);
    const wood = createPbrMaterial('wood', textureSize, 71);
    const leather = createPbrMaterial('leather', textureSize, 81);
    const dirtyGlass = createPbrMaterial('dirtyGlass', textureSize, 91, {
        transparent: true,
        opacity: 0.48,
        depthWrite: false,
        side: THREE.DoubleSide
    });

    const puddle = new THREE.MeshStandardMaterial({
        color: '#17252a',
        transparent: true,
        opacity: quality.wetReflections ? 0.52 : 0.18,
        roughness: quality.wetReflections ? 0.2 : 0.82,
        metalness: quality.wetReflections ? 0.42 : 0.04,
        depthWrite: false
    });

    const stationSignMap = createTextTexture({ title: 'WAYSTATION 07', subtitle: 'NEXT DEPARTURE' });
    const trackSignMap = createTextTexture({ title: 'TRACK 01', subtitle: 'PLATFORM EAST', accent: '#a44d39' });
    const trainLabelMap = createTextTexture({ title: 'C-071', subtitle: 'NORTHERN TRANSIT', accent: '#8c744e' });
    const posterMap = createTextTexture({ title: 'STAY ON ROUTE', subtitle: 'CIVIL NOTICE', accent: '#92714c' });
    const clockMap = createClockTexture();
    const dustMap = createRadialTexture('rgba(210,190,150,0.8)', 'rgba(210,190,150,0)');
    const steamMap = createRadialTexture('rgba(170,190,195,0.45)', 'rgba(170,190,195,0)');

    return {
        wetConcrete,
        brick,
        blackSteel,
        rustyMetal,
        trainPaint,
        oxidizedCopper,
        wood,
        leather,
        dirtyGlass,
        puddle,
        stationSignMap,
        trackSignMap,
        trainLabelMap,
        posterMap,
        clockMap,
        dustMap,
        steamMap
    };
};

export const disposeStationMaterials = (materials) => {
    const disposedTextures = new Set();
    Object.values(materials).forEach((resource) => {
        if (resource?.isTexture) {
            if (!disposedTextures.has(resource)) resource.dispose();
            disposedTextures.add(resource);
            return;
        }

        if (!resource?.isMaterial) return;
        ['map', 'normalMap', 'roughnessMap', 'aoMap', 'metalnessMap'].forEach((key) => {
            const texture = resource[key];
            if (texture && !disposedTextures.has(texture)) {
                texture.dispose();
                disposedTextures.add(texture);
            }
        });
        resource.dispose();
    });
};
