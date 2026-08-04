import { Canvas } from '@react-three/fiber';
import { useCallback, useEffect, useRef, useState } from 'react';
import * as THREE from 'three';

import LineArtStationScene from '../../components/canvas/entrance/LineArtStationScene';
import {
    getLineArtCameraPose,
    getLineArtKeyProgress,
    getLineArtPhase,
    getLineArtTouchProgress,
    getLineArtWheelProgress,
    STATION_ENTRY_MOTION,
    STATION_JOURNEY_STEPS,
    STATION_PHASE_LABELS
} from '../../config/stationEntrySceneConfig';

const LineArtStationPrototype = () => {
    const [progress, setProgress] = useState(0);
    const shellRef = useRef(null);
    const touchYRef = useRef(null);
    const phase = getLineArtPhase(progress);
    const phaseLabel = STATION_PHASE_LABELS[phase];

    const onWheel = useCallback((event) => {
        event.preventDefault();
        setProgress((current) => getLineArtWheelProgress(current, event.deltaY));
    }, []);

    const onKeyDown = useCallback((event) => {
        const nextProgress = getLineArtKeyProgress(progress, event.key);
        if (nextProgress === progress) return;
        event.preventDefault();
        setProgress(nextProgress);
    }, [progress]);

    const onTouchStart = useCallback((event) => {
        touchYRef.current = event.touches[0]?.clientY ?? null;
    }, []);

    const onTouchMove = useCallback((event) => {
        const nextY = event.touches[0]?.clientY;
        if (touchYRef.current === null || nextY === undefined) return;
        event.preventDefault();
        const previousY = touchYRef.current;
        setProgress((current) => getLineArtTouchProgress(current, previousY, nextY));
        touchYRef.current = nextY;
    }, []);

    useEffect(() => {
        shellRef.current?.focus({ preventScroll: true });
    }, []);

    return (
        <main
            ref={shellRef}
            className="lineart-station"
            data-scene-phase={phase}
            tabIndex={0}
            onWheel={onWheel}
            onKeyDown={onKeyDown}
            onTouchStart={onTouchStart}
            onTouchMove={onTouchMove}
            onTouchEnd={() => { touchYRef.current = null; }}
            aria-label="末世列车站台线稿交互原型"
        >
            <Canvas
                className="lineart-station__canvas"
                camera={{
                    position: getLineArtCameraPose(0).position,
                    fov: STATION_ENTRY_MOTION.CAMERA_FOV,
                    near: STATION_ENTRY_MOTION.CAMERA_NEAR,
                    far: STATION_ENTRY_MOTION.CAMERA_FAR
                }}
                dpr={[1, 1.5]}
                gl={{
                    antialias: true,
                    alpha: false,
                    powerPreference: 'high-performance',
                    toneMapping: THREE.NoToneMapping
                }}
                onCreated={({ gl }) => gl.setClearColor('#f3f2ed', 1)}
            >
                <LineArtStationScene progress={progress} />
            </Canvas>

            <div className="lineart-station__frame" aria-hidden="true" />

            <header className="lineart-station__header">
                <div className="lineart-station__brand">
                    <strong>W-07</strong>
                    <span>PORTFOLIO</span>
                </div>
                <div className="lineart-station__study">
                    LINE ART STUDY<br />
                    <span>REAL-TIME WEBGL</span>
                </div>
            </header>

            <aside className="lineart-station__intro" aria-label="首页介绍">
                <p className="lineart-station__eyebrow">WELCOME TO</p>
                <h1>THE TERMINAL<br />EXPRESS</h1>
                <p className="lineart-station__subhead">INTERACTIVE 3D PORTFOLIO</p>
                <div className="lineart-station__rule" />
                <p className="lineart-station__role">
                    CREATIVE DEVELOPMENT<br />
                    3D WEB / PRODUCT / SYSTEMS
                </p>
                <p className="lineart-station__body">
                    一座仍在运行的地下终点站。<br />
                    沿站台前行，登上列车，<br />
                    在每节车厢中阅读作品档案。
                </p>
            </aside>

            <section className="lineart-station__interior-copy" aria-live="polite">
                <span>CAR 01 / PROJECT ARCHIVE</span>
                <strong>WELCOME ABOARD</strong>
                <p>继续滚动，沿车厢浏览项目空间。</p>
            </section>

            <nav className="lineart-station__journey" aria-label="场景进度">
                <div className="lineart-station__instruction">
                    <span>SCROLL TO BEGIN YOUR JOURNEY</span>
                    <span className="lineart-station__mouse" aria-hidden="true" />
                </div>
                <ol>
                    {STATION_JOURNEY_STEPS.map(([number, label], index) => {
                        const stepStart = index / (STATION_JOURNEY_STEPS.length - 1);
                        const active = progress >= Math.max(0, stepStart - 0.12);
                        return (
                            <li key={number} className={active ? 'is-active' : undefined}>
                                <span>{number}</span>
                                <small>{label}</small>
                            </li>
                        );
                    })}
                </ol>
            </nav>

            <footer className="lineart-station__footer">
                <span>© 2026 · ORIGINAL CONCEPT</span>
                <span className="lineart-station__phase">
                    <b>{phaseLabel[0]}</b> / {phaseLabel[1]}
                </span>
                <span>{Math.round(progress * 100).toString().padStart(3, '0')}%</span>
            </footer>
        </main>
    );
};

export default LineArtStationPrototype;
