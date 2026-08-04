import { useState, Suspense, useEffect, useCallback, useRef, lazy } from 'react';
import { Canvas, useLoader } from '@react-three/fiber';
import { Preload, useTexture, PerformanceMonitor } from '@react-three/drei';

import Preloader from './components/dom/Preloader';
import PaperTransition from './components/dom/PaperTransition';
import StationEntryOverlay from './components/dom/StationEntryOverlay';
import { AudioProvider, useAudio } from './context/AudioManager';
import { initAudio } from './utils/audioManager';
import { PerformanceProvider, usePerformance } from './context/PerformanceContext';
import { SceneProvider, useScene } from './context/SceneContext';
import NavigationUI from './components/ui/NavigationUI';
import GlobalOverlay from './components/ui/GlobalOverlay';
import ScreenReaderOverlay from './components/ui/ScreenReaderOverlay';
import TrainRouteScreenReaderOverlay from './components/ui/TrainRouteScreenReaderOverlay';
import { useDocumentMeta } from './hooks/useDocumentMeta';
import useHorizontalHistoryNavigationGuard from './hooks/useHorizontalHistoryNavigationGuard';
import posthog from 'posthog-js';
import { loadSanityData } from './hooks/useSanityData';
import { initializeAnalytics } from './config/analytics';
import {
  STATION_ENTRY_ENABLED,
  STATION_ENTRY_PHASES
} from './config/stationEntryConfig';
import { TRAIN_ROUTE_ENABLED } from './config/trainConfig';

initializeAnalytics(posthog);

// Lazy load the heavy 3D experience
const Experience = lazy(() => import('./components/canvas/Experience'));

import './styles/main.scss';

// --- CONDITIONAL ASSET PRELOADING ---
// On high-end devices, preloads everything for zero stutter.
// On mobile/low-end devices, only preloads core textures to prevent Out Of Memory crashes.
import { 
  ENTRANCE_TEXTURES, 
  CORRIDOR_TEXTURES, 
  UI_TEXTURES,
  PRELOAD_ALL, 
  PRELOAD_LOADER,
  ABOUT_TEXTURES,
  IMAGE_ASSETS,
  filterTexturesByDevice
} from './config/texturePreloadList';
import { TextureLoader } from 'three';

// Standard Browser-level Image Preloader (for <img> tags)
const preloadBrowserImage = (path) => {
  if (typeof window === 'undefined') return;
  const img = new Image();
  img.src = path;
};

const isMobileDevice = /iPhone|iPad|iPod|Android/i.test(navigator.userAgent || '');
const isWeakCPU = typeof navigator.hardwareConcurrency !== 'undefined' && navigator.hardwareConcurrency <= 4;
const isLowRAM = typeof navigator.deviceMemory !== 'undefined' && navigator.deviceMemory <= 4;
const isSmallScreen = typeof window !== 'undefined' && window.innerWidth < 450;
const isLowEnd = isMobileDevice || isWeakCPU || isLowRAM || isSmallScreen;

// Refined check for "hover capability" (non-touch devices should have hover: hover)
// Laptops with touch screens (which also have a mouse/trackpad) will return true here.
const supportsHover = typeof window !== 'undefined' && window.matchMedia('(hover: hover)').matches;

// Trigger Three.js preloads at module level (as standard for Drei)
if (isLowEnd) {
  const CORE_TEXTURES = [...ENTRANCE_TEXTURES, ...CORRIDOR_TEXTURES, ...UI_TEXTURES, ...IMAGE_ASSETS];
  const filteredCore = filterTexturesByDevice(CORE_TEXTURES, supportsHover);
  const filteredAbout = filterTexturesByDevice(ABOUT_TEXTURES, supportsHover);

  filteredCore.forEach(path => useTexture.preload(path));
  filteredAbout.forEach(path => useLoader.preload(TextureLoader, path));
} else {
  const filteredAll = filterTexturesByDevice(PRELOAD_ALL, supportsHover);
  const filteredLoader = filterTexturesByDevice(PRELOAD_LOADER, supportsHover);
  
  filteredAll.forEach(path => useTexture.preload(path));
  filteredLoader.forEach(path => useLoader.preload(TextureLoader, path));
}

// Helper component to handle global audio enable on interaction
const GlobalAudioEnabler = () => {
  const { enableAudio } = useAudio();
  useEffect(() => {
    const interactionEvents = ['pointerdown', 'touchstart', 'wheel', 'keydown'];
    let enabled = false;
    const removeListeners = () => {
      interactionEvents.forEach((eventName) => {
        window.removeEventListener(eventName, handleInteraction);
      });
    };
    const handleInteraction = () => {
      if (enabled) return;
      enabled = true;
      removeListeners();
      enableAudio();
    };

    interactionEvents.forEach((eventName) => {
      window.addEventListener(eventName, handleInteraction, {
        passive: true
      });
    });

    return () => {
      removeListeners();
    };
  }, [enableAudio]);
  return null;
};

// Bridge component to use hooks inside SceneProvider
// Handles dynamic meta tags + deep link auto-teleport
function DocumentMetaBridge() {
  useDocumentMeta({ roomNavigationEnabled: !TRAIN_ROUTE_ENABLED });

  const {
    initialRoom,
    deeplinkHandled: deeplinkHandledRef,
    hasEntered,
    teleportTo
  } = useScene();

  // Deep linking: if user lands on e.g. /gallery, auto-teleport after scene loads
  useEffect(() => {
    if (
      !TRAIN_ROUTE_ENABLED
      && initialRoom
      && hasEntered
      && !deeplinkHandledRef.current
    ) {
      deeplinkHandledRef.current = true;
      // Small delay to let the corridor render first
      const teleportTimer = window.setTimeout(() => teleportTo(initialRoom), 300);
      return () => window.clearTimeout(teleportTimer);
    }

    return undefined;
  }, [initialRoom, hasEntered, teleportTo, deeplinkHandledRef]);

  return null;
}

const EntryAwareInterface = ({
  isLoaded,
  entryPhase,
  qualityTier,
  progressRef,
  phaseSinkRef
}) => {
  const { hasEntered } = useScene();

  if (!isLoaded) return null;

  return (
    <>
      {STATION_ENTRY_ENABLED && !hasEntered && (
        <StationEntryOverlay
          phase={entryPhase}
          qualityTier={qualityTier}
          progressRef={progressRef}
          phaseSinkRef={phaseSinkRef}
        />
      )}

      {(!STATION_ENTRY_ENABLED || hasEntered) && (
        <>
          <NavigationUI />
          <GlobalOverlay />
          <PaperTransition />
          {TRAIN_ROUTE_ENABLED
            ? <TrainRouteScreenReaderOverlay />
            : <ScreenReaderOverlay />}
        </>
      )}
    </>
  );
};

function AppContent() {
  useHorizontalHistoryNavigationGuard();

  const [isLoaded, setIsLoaded] = useState(false);
  const [sceneReady, setSceneReady] = useState(false);
  const [entryTerminalPhase, setEntryTerminalPhase] = useState(() => (
    STATION_ENTRY_ENABLED ? null : STATION_ENTRY_PHASES.COMPLETE
  ));
  const stationScenePhaseSinkRef = useRef(null);
  const stationEntryProgressRef = useRef(0);
  const entryPhase = entryTerminalPhase ?? STATION_ENTRY_PHASES.PLATFORM;

  // Use Performance Context
  const { settings, downgradeTier, tier } = usePerformance();

  // Force initialize audio in the background on mount
  useEffect(() => {
    initAudio();
  }, []);

  const handleSceneReady = useCallback(() => {
    requestAnimationFrame(() => {
      setSceneReady(true);
    });
  }, []);

  const handleStationPhaseChange = useCallback((nextPhase) => {
    stationScenePhaseSinkRef.current?.(nextPhase);
  }, []);

  const handleStationCameraComplete = useCallback(() => {
    setEntryTerminalPhase(STATION_ENTRY_PHASES.HANDOFF);
  }, []);

  return (
    <AudioProvider>
      <SceneProvider>
        <DocumentMetaBridge />
        <GlobalAudioEnabler />
        <div className="app">
          {/* Full screen 3D Canvas */}
          <div className="canvas-wrapper">
            <Canvas
              camera={{
                position: [0, 0.2, 28],
                fov: 60,
                near: 0.1,
                far: 150
              }}
              gl={{
                antialias: settings.antialias,
                alpha: false,
                powerPreference: settings.powerPreference,
                localClippingEnabled: true,
                failIfMajorPerformanceCaveat: true
              }}
              dpr={settings.dpr}
              shadows={settings.shadows}
            >
              <color attach="background" args={['#fafafa']} />
              <fog attach="fog" args={['#fafafa', 15, 50]} />

              {/* Scale performance down if fps drops */}
              <PerformanceMonitor
                onDecline={() => downgradeTier()}
                flipflops={3}
                onFallback={() => downgradeTier()}
              />

              {/* Advanced FPS & Performance Monitor */}
              {/* <Perf position="top-left" minimal={false} /> */}

              <Suspense fallback={null}>
                <Experience
                  onSceneReady={handleSceneReady}
                  performanceTier={tier}
                  stationEntryPhase={entryPhase}
                  stationEntryProgressRef={stationEntryProgressRef}
                  onStationCameraComplete={handleStationCameraComplete}
                  onStationPhaseChange={handleStationPhaseChange}
                />
                <Preload all />
              </Suspense>
            </Canvas>
          </div>

          {/* Navigation UI follows the narrow SceneProvider state subtree. */}
          <EntryAwareInterface
            isLoaded={isLoaded}
            entryPhase={entryPhase}
            qualityTier={tier}
            progressRef={stationEntryProgressRef}
            phaseSinkRef={stationScenePhaseSinkRef}
          />

          {/* 2D Preloader */}
          <Preloader
            ready={sceneReady}
            onComplete={() => setIsLoaded(true)}
          />
        </div>
      </SceneProvider>
    </AudioProvider>
  );
}

import { AchievementsProvider } from './context/AchievementsContext';

export default function App() {
  // Preload browser-based images (for standard <img> tags) immediately upon mounting App
  // This ensures they are in the network waterfall during the initial loading phase.
  useEffect(() => {
    // Eagerly preload Sanity CMS data and images
    loadSanityData();

    const filteredImages = filterTexturesByDevice(IMAGE_ASSETS, supportsHover);
    // console.log(`[Preload] Triggering browser-level image preloads for ${filteredImages.length} assets.`);
    filteredImages.forEach(path => preloadBrowserImage(path));
  }, []);

  return (
    <PerformanceProvider>
      <AchievementsProvider>
        <AppContent />
      </AchievementsProvider>
    </PerformanceProvider>
  );
}
