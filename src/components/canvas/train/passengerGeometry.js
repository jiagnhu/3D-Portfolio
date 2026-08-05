const BUILD_SCALE = Object.freeze({ small: 0.9, medium: 1, broad: 1.08 });

export const buildPassengerSprite = (character, { local = false } = {}) => {
    const [anchorX, anchorY, anchorZ] = character.anchor.position;
    const inward = character.anchor.side === 'left' ? 1 : -1;
    const standing = character.anchor.posture === 'standing';
    const ageScale = character.age === 'child' ? 0.8 : 1;
    const size = (standing ? 3 : 2.35) * (BUILD_SCALE[character.build] ?? 1) * ageScale;
    const xOffset = inward * (standing ? 0.04 : 0.08);
    const yOffset = standing ? size / 2 : 0.66;
    return {
        id: `${character.id}-paper-cutout`,
        position: [
            local ? xOffset : anchorX + xOffset,
            (local ? 0 : anchorY) + yOffset,
            local ? 0 : anchorZ
        ],
        rotation: [
            0,
            inward > 0 ? -0.32 : 0.32,
            character.pose === 'sleeping' ? 0.05 * inward : 0
        ],
        scale: [size * inward, size, 1],
        atlasRect: character.spriteAtlasRect
    };
};
