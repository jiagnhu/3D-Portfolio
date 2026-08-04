import { SCENE_MODES } from './sceneMode.js';
import { createTrainAmbience } from './trainAmbience.js';
import { TRAIN_JOURNEY_PHASES } from './trainJourneyState.js';

export const SCENE_AUDIO_MODES = Object.freeze({
    STATION: 'station',
    TRAIN: SCENE_MODES.TRAIN,
    GALLERY: SCENE_MODES.GALLERY,
    STUDIO: SCENE_MODES.STUDIO,
    ABOUT: SCENE_MODES.ABOUT,
    CONTACT: SCENE_MODES.CONTACT
});

export const TRAIN_AMBIENCE_BASE_VOLUME = 0.18;
export const SCENE_AUDIO_FADE_SECONDS = 0.45;
const MIX_FADE_SECONDS = 0.12;
const TRAIN_AUDIO_PHASES = new Set([
    TRAIN_JOURNEY_PHASES.RIDING,
    TRAIN_JOURNEY_PHASES.DEPARTING
]);

export const getJourneySceneAudioMode = ({
    hasEntered,
    sceneMode,
    journeyPhase
}) => {
    if (!hasEntered) return SCENE_AUDIO_MODES.STATION;
    if (sceneMode !== SCENE_MODES.TRAIN) return sceneMode;
    return TRAIN_AUDIO_PHASES.has(journeyPhase)
        ? SCENE_AUDIO_MODES.TRAIN
        : SCENE_AUDIO_MODES.STATION;
};

export const getTrainAmbienceTargetGain = ({
    mode,
    enabled,
    muted,
    volume
}) => {
    if (!enabled || muted || mode !== SCENE_AUDIO_MODES.TRAIN) return 0;
    const safeVolume = Math.max(0, Math.min(1, Number(volume) || 0));
    return TRAIN_AMBIENCE_BASE_VOLUME * safeVolume;
};

export const createSceneAudioController = ({
    createTrainAmbience: createAmbience = createTrainAmbience
} = {}) => {
    let mode = SCENE_AUDIO_MODES.STATION;
    let enabled = false;
    let muted = false;
    let volume = 0.5;
    let ambience = null;
    let creationAttempted = false;
    let revision = 0;

    const ensureAmbience = () => {
        if (!creationAttempted) {
            ambience = createAmbience();
            creationAttempted = true;
        }
        return ambience;
    };

    const apply = async (durationSeconds = SCENE_AUDIO_FADE_SECONDS) => {
        const requestRevision = ++revision;
        if (!enabled) return;

        const engine = ensureAmbience();
        if (!engine) return;
        try {
            await engine.resume();
        } catch {
            return;
        }
        if (requestRevision !== revision) return;

        engine.fadeTo(getTrainAmbienceTargetGain({
            mode,
            enabled,
            muted,
            volume
        }), durationSeconds);
    };

    return {
        enable() {
            enabled = true;
            return apply();
        },
        setMode(nextMode) {
            mode = nextMode;
            return apply();
        },
        setMix(nextMix) {
            muted = Boolean(nextMix.muted);
            volume = nextMix.volume;
            return apply(MIX_FADE_SECONDS);
        },
        dispose() {
            revision += 1;
            ambience?.dispose();
            ambience = null;
        }
    };
};
