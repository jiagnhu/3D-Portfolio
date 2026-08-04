export const SCENE_MODES = Object.freeze({
    TRAIN: 'train',
    GALLERY: 'gallery',
    STUDIO: 'studio',
    ABOUT: 'about',
    CONTACT: 'contact'
});

const ROOM_SCENE_MODES = new Set([
    SCENE_MODES.GALLERY,
    SCENE_MODES.STUDIO,
    SCENE_MODES.ABOUT,
    SCENE_MODES.CONTACT
]);

export const getSceneMode = (currentRoom) => (
    ROOM_SCENE_MODES.has(currentRoom) ? currentRoom : SCENE_MODES.TRAIN
);

export const isTrainSceneMode = (sceneMode) => (
    sceneMode === SCENE_MODES.TRAIN
);
