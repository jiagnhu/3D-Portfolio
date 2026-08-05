const part = (id, position, scale, rotation = [0, 0, 0]) => ({
    id, position, scale, rotation
});

const buildScale = Object.freeze({ small: 0.88, medium: 1, broad: 1.12 });

export const buildPassengerBodyParts = (character, { local = false } = {}) => {
    const [anchorX, anchorY, anchorZ] = character.anchor.position;
    const baseX = local ? 0 : anchorX;
    const baseY = local ? 0 : anchorY;
    const baseZ = local ? 0 : anchorZ;
    const inward = character.anchor.side === 'left' ? 1 : -1;
    const width = buildScale[character.build] ?? 1;
    const reading = character.pose === 'reading' || character.pose === 'notebook';
    const sleeping = character.pose === 'sleeping';
    const standing = character.anchor.posture === 'standing';
    const armY = standing ? baseY + 1.14 : reading ? baseY + 0.5 : baseY + 0.35;
    const armX = baseX + (inward * (reading ? 0.36 : 0.12));
    const headSize = character.age === 'child' ? 0.62 : 0.76;
    const headY = baseY + (standing ? 2 : 1.22);
    const prefix = character.id;
    const items = [
        part(`${prefix}-torso`, [baseX, baseY + (standing ? 1.34 : 0.58), baseZ], [0.5 * width, 0.72, 0.42]),
        part(`${prefix}-hips`, [baseX, baseY + (standing ? 0.88 : 0.15), baseZ], [0.52 * width, 0.18, 0.4]),
        part(`${prefix}-head-backing`, [baseX + (inward * 0.01), headY, baseZ], [0.07, headSize, headSize]),
        part(`${prefix}-arm-a`, [armX, armY, baseZ - 0.25], [0.42, 0.13, 0.13], [0, 0, reading ? -0.25 * inward : 0.15 * inward]),
        part(`${prefix}-arm-b`, [armX, armY, baseZ + 0.25], [0.42, 0.13, 0.13], [0, 0, reading ? -0.25 * inward : -0.1 * inward]),
        ...(standing ? [
            part(`${prefix}-thigh-a`, [baseX, baseY + 0.58, baseZ - 0.2], [0.17, 0.58, 0.17]),
            part(`${prefix}-thigh-b`, [baseX, baseY + 0.58, baseZ + 0.2], [0.17, 0.58, 0.17]),
            part(`${prefix}-shin-a`, [baseX, baseY + 0.12, baseZ - 0.2], [0.16, 0.52, 0.16]),
            part(`${prefix}-shin-b`, [baseX, baseY + 0.12, baseZ + 0.2], [0.16, 0.52, 0.16])
        ] : [
            part(`${prefix}-thigh-a`, [baseX + (inward * 0.3), baseY + 0.02, baseZ - 0.2], [0.58, 0.16, 0.16]),
            part(`${prefix}-thigh-b`, [baseX + (inward * 0.3), baseY + 0.02, baseZ + 0.2], [0.58, 0.16, 0.16]),
            part(`${prefix}-shin-a`, [baseX + (inward * 0.58), baseY - 0.28, baseZ - 0.2], [0.16, 0.52, 0.16]),
            part(`${prefix}-shin-b`, [baseX + (inward * 0.58), baseY - 0.28, baseZ + 0.2], [0.16, 0.52, 0.16])
        ])
    ];
    if (character.outfit.includes('coat') || character.outfit.includes('jacket')) {
        items.push(part(`${prefix}-coat`, [baseX - (inward * 0.04), baseY + (standing ? 1.22 : 0.42), baseZ], [0.55 * width, 0.5, 0.46]));
    }
    const collarWidth = character.presentation === 'feminine'
        ? 0.34
        : character.presentation === 'masculine' ? 0.24 : 0.29;
    items.push(part(
        `${prefix}-${character.presentation}-collar`,
        [baseX + (inward * 0.28), baseY + (standing ? 1.55 : 0.78), baseZ],
        [0.08, 0.16, collarWidth]
    ));
    if (character.prop === 'book' || reading) {
        items.push(part(`${prefix}-book`, [baseX + (inward * 0.62), baseY + (standing ? 1.08 : 0.42), baseZ], [0.08, 0.34, 0.46], [0, 0, 0.2 * inward]));
    }
    if (character.prop === 'bag') {
        items.push(part(`${prefix}-bag`, [baseX + (inward * 0.28), baseY + (standing ? 0.3 : -0.28), baseZ + 0.42], [0.48, 0.46, 0.32]));
    }
    if (character.prop === 'bottle') {
        items.push(part(`${prefix}-bottle`, [baseX + (inward * 0.42), baseY + (standing ? 0.86 : 0.3), baseZ + 0.34], [0.12, 0.32, 0.12]));
    }
    if (character.prop === 'ticket') {
        items.push(part(`${prefix}-ticket`, [baseX + (inward * 0.5), baseY + (standing ? 1.05 : 0.42), baseZ], [0.04, 0.18, 0.28]));
    }
    if (sleeping) items[0].rotation = [0, 0, 0.08 * inward];
    return items;
};

export const buildPassengerHead = (character, { local = false } = {}) => {
    const [anchorX, anchorY, anchorZ] = character.anchor.position;
    const inward = character.anchor.side === 'left' ? 1 : -1;
    const standing = character.anchor.posture === 'standing';
    return {
        id: `${character.id}-head`,
        position: [local ? inward * 0.04 : anchorX + (inward * 0.04), (local ? 0 : anchorY) + (standing ? 2 : 1.22), local ? 0 : anchorZ],
        rotation: [0, inward > 0 ? Math.PI / 2 : -Math.PI / 2, character.pose === 'sleeping' ? 0.12 * inward : 0],
        scale: [character.age === 'child' ? 0.68 : 0.82, character.age === 'child' ? 0.68 : 0.82, 1],
        atlasRect: character.headAtlasRect
    };
};
