import { useCallback, useEffect, useMemo, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import * as THREE from 'three';

import CinematicStationScene from './CinematicStationScene';
import {
    getCinematicQuality,
    getInitialCinematicTier
} from './cinematicConfig';

const CinematicStationEntryPrototype = () => {
    const [tier, setTier] = useState(getInitialCinematicTier);
    const [boarding, setBoarding] = useState(false);
    const [boardingComplete, setBoardingComplete] = useState(false);
    const quality = useMemo(() => getCinematicQuality(tier), [tier]);

    const beginBoarding = useCallback(() => {
        if (boarding) return;
        setBoarding(true);
    }, [boarding]);

    const returnToPlatform = useCallback(() => {
        setBoarding(false);
        setBoardingComplete(false);
    }, []);

    useEffect(() => {
        const handleKeyDown = (event) => {
            if (event.key === 'Enter') beginBoarding();
            if (event.key === 'Escape') returnToPlatform();
        };

        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [beginBoarding, returnToPlatform]);

    return (
        <main className="cinematic-station" data-quality={tier}>
            <Canvas
                shadows={quality.shadows}
                dpr={quality.dpr}
                camera={{ position: [-6.8, -0.15, 17], fov: 52, near: 0.1, far: 150 }}
                gl={{ antialias: tier !== 'LOW', powerPreference: 'high-performance' }}
                onCreated={({ gl }) => {
                    gl.toneMapping = THREE.ACESFilmicToneMapping;
                    gl.toneMappingExposure = 1.12;
                    gl.outputColorSpace = THREE.SRGBColorSpace;
                }}
            >
                <CinematicStationScene
                    boarding={boarding}
                    quality={quality}
                    tier={tier}
                    onBoardingComplete={() => setBoardingComplete(true)}
                />
            </Canvas>

            <section className="cinematic-hud" aria-label="末世站台入口界面">
                <header className="cinematic-brand">
                    <span>W-07 / NORTHERN LINE</span>
                    <strong>LAST SERVICE</strong>
                </header>

                <nav className="cinematic-controls" aria-label="原型设置">
                    <button
                        type="button"
                        onClick={() => setTier((current) => current === 'LOW' ? 'HIGH' : 'LOW')}
                        aria-label="切换画面质量"
                    >
                        QUALITY&nbsp; {tier}
                    </button>
                    <button type="button" aria-label="声音设置">SOUND&nbsp; ON</button>
                </nav>

                <aside className="cinematic-copy">
                    <span className="cinematic-copy__eyebrow">FINAL DEPARTURE · TRACK 01</span>
                    <h1>WAYSTATION<br /><em>07</em></h1>
                    <p>被遗忘的线路仍在运行。穿过站台，登上最后一班列车。</p>
                    <dl>
                        <div><dt>DESTINATION</dt><dd>UNKNOWN</dd></div>
                        <div><dt>STATUS</dt><dd>{boardingComplete ? 'IN TRANSIT' : 'BOARDING'}</dd></div>
                        <div><dt>CAR</dt><dd>01</dd></div>
                    </dl>
                </aside>

                <div className="cinematic-focus" aria-hidden="true" />

                {!boardingComplete && (
                    <button
                        className="cinematic-board"
                        type="button"
                        onClick={beginBoarding}
                        disabled={boarding}
                    >
                        <i aria-hidden="true"><b /></i>
                        <span>{boarding ? '正在登车' : '登上列车'}</span>
                        <kbd>ENTER</kbd>
                    </button>
                )}

                <footer className="cinematic-footer">
                    <span>LOCAL TIME&nbsp; 23:47:12</span>
                    <span>{boardingComplete ? 'ESC · 返回站台' : 'PLATFORM SYSTEMS · ACTIVE'}</span>
                </footer>
            </section>
        </main>
    );
};

export default CinematicStationEntryPrototype;
