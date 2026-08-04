import { createContext, useContext, useState, useEffect, useRef, useCallback } from 'react';
import { createSceneAudioController } from '../utils/sceneAudio.js';

const AudioContext = createContext({
    isMuted: false,
    toggleMute: () => { },
    play: () => { },
    enableAudio: () => { },
    setSceneAudioMode: () => { },
    audioEnabled: false,
    globalVolume: 0.5,
    setGlobalVolume: () => { },
});

export const useAudio = () => useContext(AudioContext);

export const AudioProvider = ({ children }) => {
    // Persist mute preference
    const [isMuted, setIsMuted] = useState(() => {
        const saved = localStorage.getItem('audio_muted');
        return saved === 'true';
    });

    // Persist volume preference (0.0 to 1.0)
    const [globalVolume, setGlobalVolume] = useState(() => {
        const saved = localStorage.getItem('audio_volume');
        return saved !== null ? parseFloat(saved) : 0.5;
    });

    const [audioEnabled, setAudioEnabled] = useState(false);
    const audioEnabledRef = useRef(false);
    const trainAmbienceControllerRef = useRef(null);

    if (trainAmbienceControllerRef.current == null) {
        trainAmbienceControllerRef.current = createSceneAudioController();
    }

    // Track active sounds to stop them later
    const activeSounds = useRef({});

    useEffect(() => {
        localStorage.setItem('audio_muted', isMuted);
        localStorage.setItem('audio_volume', globalVolume);

        // Update all active sounds
        Object.values(activeSounds.current).forEach(audio => {
            if (audio) {
                audio.muted = isMuted;
                // Scale effective volume by global volume
                // We stored the requested "base" volume on the object as _baseVolume
                const base = audio._baseVolume !== undefined ? audio._baseVolume : 1.0;
                let targetVol = base * globalVolume;
                audio.volume = Math.max(0, Math.min(1, targetVol));
            }
        });

        void trainAmbienceControllerRef.current.setMix({
            muted: isMuted,
            volume: globalVolume
        });

    }, [isMuted, globalVolume]);

    useEffect(() => () => {
        Object.values(activeSounds.current).forEach((audio) => audio?.pause());
        activeSounds.current = {};
        trainAmbienceControllerRef.current?.dispose();
    }, []);

    const toggleMute = () => setIsMuted(prev => !prev);

    // Enhanced setter that auto-unmutes if user manually drags slider above 0
    const enhancedSetGlobalVolume = useCallback((vol) => {
        if (typeof vol === 'function') {
            setGlobalVolume(prev => {
                const newVol = vol(prev);
                if (newVol > 0) setIsMuted(false);
                return newVol;
            });
        } else {
            setGlobalVolume(vol);
            if (vol > 0) setIsMuted(false);
        }
    }, []);

    // Call this on first interaction
    const enableAudio = useCallback(() => {
        if (!audioEnabledRef.current) {
            audioEnabledRef.current = true;
            setAudioEnabled(true);
        }
        void trainAmbienceControllerRef.current.enable();
    }, []);

    const setSceneAudioMode = useCallback((mode) => {
        void trainAmbienceControllerRef.current.setMode(mode);
    }, []);

    const play = useCallback((soundName, { loop = false, volume = 1.0 } = {}) => {
        // Graceful degradation if files missing
        const soundPaths = {
            'szumwiatru': '/sounds/szumwiatru.mp3', // Szum wiatru w pokoju About
            'szummiasta': '/sounds/szummiasta.mp3', // Szum miasta w pokoju The Gallery
            'uchyleniedrzwi': '/sounds/uchyleniedrzwi.mp3', // Skrzypienie przy najechaniu
            'otwarciedrzwi': '/sounds/otwarciedrzwi.mp3',   // Otwarcie głównych/bocznych drzwi
            'zamknieciedrzwi': '/sounds/zamknieciedrzwi.mp3' // Zamykanie drzwi
        };
        const path = soundPaths[soundName] || `/sounds/${soundName}.mp3`;

        // In "simulation mode" or if file missing, this might error.
        // We'll trust the browser to handle 404s without crashing JS.
        const audio = new Audio(path);

        // Store metadata
        audio.loop = loop;
        audio._baseVolume = volume; // Custom prop to remember intended relative mix

        // Apply current global state
        audio.muted = isMuted;
        let targetVol = volume * globalVolume;
        audio.volume = Math.max(0, Math.min(1, targetVol));

        // Store reference (clearing old one if exists with same name for simplicity)
        if (activeSounds.current[soundName]) {
            activeSounds.current[soundName].pause();
        }
        activeSounds.current[soundName] = audio;

        // Simulation log
        // console.log(`[Audio] Playing ${soundName} (loop: ${loop}, vol: ${audio.volume.toFixed(2)})`);

        // Attempt to play
        const playPromise = audio.play();

        if (playPromise !== undefined) {
            playPromise.catch(error => {
                if (error.name === 'NotAllowedError') {
                    // console.warn('[Audio] Auto-play blocked. Waiting for interaction.');
                } else if (error.name === 'NotSupportedError' || error.message.includes('404')) {
                    // Silently fail if file is missing for SOTD clean console
                } else {
                    // console.warn('[Audio] Play error:', error);
                }
            });
        }

        // Return a handle to stop it
        return {
            stop: () => {
                audio.pause();
                audio.currentTime = 0;
                delete activeSounds.current[soundName];
            },
            fade: () => {
                // For now just stop
                audio.pause();
                delete activeSounds.current[soundName];
            }
        };
    }, [isMuted, globalVolume]);

    return (
        <AudioContext.Provider value={{
            isMuted,
            toggleMute,
            globalVolume,
            setGlobalVolume: enhancedSetGlobalVolume,
            play,
            enableAudio,
            setSceneAudioMode,
            audioEnabled
        }}>
            {children}
        </AudioContext.Provider>
    );
};
