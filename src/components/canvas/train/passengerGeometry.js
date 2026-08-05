const BUILD_SCALE = Object.freeze({ small: 0.9, medium: 1, broad: 1.08 });
const SEATED_INWARD_OFFSET = 0.8;

export const buildPassengerSprite = (character, { local = false } = {}) => {
    const [anchorX, anchorY, anchorZ] = character.anchor.position;
    const inward = character.anchor.side === 'left' ? 1 : -1;
    const standing = character.anchor.posture === 'standing';
    const ageScale = character.age === 'child' ? 0.8 : 1;
    const size = (standing ? 1.65 : 1.9) * (BUILD_SCALE[character.build] ?? 1) * ageScale;
    const rotationY = inward > 0 ? -0.32 : 0.32;
    const rotationZ = character.pose === 'sleeping' ? 0.05 * inward : 0;
    const scaleX = size * inward * character.spriteProfile.sourceFacing;
    let position;

    if (standing) {
        const xOffset = inward * 0.04;
        position = [
            local ? xOffset : anchorX + xOffset,
            (local ? 0 : anchorY) + (size / 2),
            local ? 0 : anchorZ
        ];
    } else {
        const [seatX, seatY] = character.spriteProfile.seatAnchor;
        const localHipX = (seatX - 0.5) * scaleX;
        const localHipY = (seatY - 0.5) * size;
        const cosY = Math.cos(rotationY);
        const sinY = Math.sin(rotationY);
        const cosZ = Math.cos(rotationZ);
        const sinZ = Math.sin(rotationZ);
        const rotatedHipX = (cosY * cosZ * localHipX) - (cosY * sinZ * localHipY);
        const rotatedHipY = (sinZ * localHipX) + (cosZ * localHipY);
        const rotatedHipZ = (-sinY * cosZ * localHipX) + (sinY * sinZ * localHipY);
        position = [
            (local ? 0 : anchorX) + (inward * SEATED_INWARD_OFFSET) - rotatedHipX,
            (local ? 0 : anchorY) - rotatedHipY,
            (local ? 0 : anchorZ) - rotatedHipZ
        ];
    }

    return {
        id: `${character.id}-paper-cutout`,
        position,
        rotation: [0, rotationY, rotationZ],
        scale: [scaleX, size, 1],
        atlasRect: character.spriteAtlasRect
    };
};
