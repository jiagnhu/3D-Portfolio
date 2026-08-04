import { useCallback, useEffect, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import * as THREE from 'three';

import StationEntryScene from './StationEntryScene';

const StationEntryPrototype = () => {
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
        <main className="station-prototype">
            <Canvas
                shadows
                camera={{ position: [9, 0.25, 11], fov: 55, near: 0.1, far: 130 }}
                gl={{ antialias: true, powerPreference: 'high-performance' }}
                onCreated={({ gl }) => {
                    gl.toneMapping = THREE.ACESFilmicToneMapping;
                    gl.toneMappingExposure = 1.12;
                }}
            >
                <StationEntryScene
                    boarding={boarding}
                    onBoardingComplete={() => setBoardingComplete(true)}
                />
            </Canvas>

            <section className="station-hud" aria-label="站台登车界面">
                <header className="station-label">
                    <span className="station-label__eyebrow">NORTHERN TRANSIT AUTHORITY</span>
                    <strong>WAYSTATION 07</strong>
                    <span className="station-label__status">
                        <i aria-hidden="true" /> SERVICE ACTIVE
                    </span>
                </header>

                <nav className="utility-controls" aria-label="声音与设置">
                    <button type="button" aria-label="声音设置">SND</button>
                    <button type="button" aria-label="图形设置">CFG</button>
                </nav>

                <div className="focus-reticle" aria-hidden="true" />

                <aside className="route-status" aria-label="登车状态">
                    <span className="route-status__index">01</span>
                    <div>
                        <strong>{boardingComplete ? 'CAR 01 · ONLINE' : 'CAR 01 · BOARDING'}</strong>
                        <span>{boardingComplete ? 'INNER ROUTE READY' : 'PLATFORM ACCESS / EAST SIDE'}</span>
                    </div>
                    <div className="route-status__line" aria-hidden="true">
                        <i />
                    </div>
                </aside>

                {!boardingComplete && (
                    <button
                        className="boarding-action"
                        type="button"
                        onClick={beginBoarding}
                        disabled={boarding}
                    >
                        <span className="boarding-action__door" aria-hidden="true">
                            <i />
                        </span>
                        <span>{boarding ? '登车中' : '登上列车'}</span>
                        <kbd>ENTER</kbd>
                    </button>
                )}

                <p className="interaction-hint">
                    {boardingComplete ? '按 ESC 返回站台' : '点击登车门或按 Enter'}
                </p>
            </section>
        </main>
    );
};

export default StationEntryPrototype;
