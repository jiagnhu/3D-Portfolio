import { useCallback, useEffect, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import * as THREE from 'three';

import RetroStationScene from './RetroStationScene';

const RetroStationEntryPrototype = () => {
    const [boarding, setBoarding] = useState(false);
    const [boardingComplete, setBoardingComplete] = useState(false);

    const beginBoarding = useCallback(() => {
        if (boarding) return;
        setBoarding(true);
    }, [boarding]);

    useEffect(() => {
        const handleKeyDown = (event) => {
            if (event.key === 'Enter') beginBoarding();
            if (event.key === 'Escape') {
                setBoarding(false);
                setBoardingComplete(false);
            }
        };

        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [beginBoarding]);

    return (
        <main className="retro-station">
            <Canvas
                shadows
                camera={{ position: [-8, 0.35, 14], fov: 54, near: 0.1, far: 140 }}
                gl={{ antialias: true, powerPreference: 'high-performance' }}
                onCreated={({ gl }) => {
                    gl.toneMapping = THREE.ACESFilmicToneMapping;
                    gl.toneMappingExposure = 1.16;
                }}
            >
                <RetroStationScene
                    boarding={boarding}
                    onBoardingComplete={() => setBoardingComplete(true)}
                />
            </Canvas>

            <section className="retro-interface" aria-label="复古终点站入口界面">
                <header className="retro-brand">
                    <strong>W·07</strong>
                    <span>PORTFOLIO<br />ARCHIVE</span>
                </header>

                <button className="retro-sound" type="button" aria-label="声音开关">
                    SOUND<br /><strong>ON</strong><i aria-hidden="true" />
                </button>

                <aside className="retro-intro">
                    <span className="retro-intro__eyebrow">WELCOME TO</span>
                    <h1>
                        <span>LAST</span>
                        <span>WAYSTATION</span>
                    </h1>
                    <p className="retro-intro__subtitle">AN INTERACTIVE JOURNEY · ARCHIVE 07</p>
                    <ul className="retro-intro__facts">
                        <li>CREATIVE DEVELOPER</li>
                        <li>REACT / THREE.JS / GSAP</li>
                        <li>POST-APOCALYPTIC PORTFOLIO</li>
                    </ul>
                    <p className="retro-intro__description">
                        Board the final service. Explore the archive carriages,
                        project compartments and records left along the route.
                    </p>
                    <button
                        className="retro-begin"
                        type="button"
                        onClick={beginBoarding}
                        disabled={boarding}
                    >
                        <span>
                            {boardingComplete
                                ? 'CAR 01 ONLINE'
                                : boarding
                                    ? 'BOARDING IN PROGRESS'
                                    : 'ENTER TO BEGIN THE JOURNEY'}
                        </span>
                        <i aria-hidden="true"><b /></i>
                    </button>
                </aside>

                <div className="retro-clock" aria-label="站台时钟">
                    <i className="retro-clock__hour" />
                    <i className="retro-clock__minute" />
                    <b />
                </div>

                <aside className="retro-departure" aria-label="发车信息">
                    <span>NEXT DEPARTURE</span>
                    <strong>{boardingComplete ? 'SERVICE ACTIVE' : 'YOUR JOURNEY'}</strong>
                    <strong>{boardingComplete ? 'CAR 01 ONLINE' : 'STARTS HERE'}</strong>
                    <small>DEP&nbsp;&nbsp;&nbsp;&nbsp;10:00:00</small>
                </aside>

                <aside className="retro-track" aria-label="轨道编号">
                    <span>TRACK</span>
                    <strong>07</strong>
                    <i aria-hidden="true" />
                </aside>

                <div className="retro-reticle" aria-hidden="true" />

                <footer className="retro-footer">
                    <span>© 2026 · ORIGINAL INTERACTIVE PORTFOLIO</span>
                    <span>{boardingComplete ? 'ESC · RETURN TO PLATFORM' : 'FINAL SERVICE · NOW BOARDING'}</span>
                </footer>
            </section>
        </main>
    );
};

export default RetroStationEntryPrototype;
