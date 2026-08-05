import { useCallback, useEffect, useRef, useState } from 'react';

import { STATION_ENTRY_PHASES } from '../../config/stationEntryConfig';
import { PORTFOLIO_PROFILE } from '../../config/portfolioContent';
import {
    clampLineArtProgress,
    getLineArtPhaseIndex,
    getLineArtKeyProgress,
    getLineArtTouchProgress,
    getLineArtWheelProgress,
    LINE_ART_PHASES,
    STATION_ENTRY_INPUT,
    STATION_JOURNEY_STEPS,
    STATION_PHASE_LABELS
} from '../../config/stationEntrySceneConfig';
import '../../styles/StationEntryOverlay.scss';
import { isHorizontalWheelGesture } from '../../utils/wheelGestures';

const StationEntryOverlay = ({
    phase,
    qualityTier,
    progressRef,
    phaseSinkRef
}) => {
    const [scenePhase, setScenePhase] = useState(LINE_ART_PHASES.STATION);
    const controlsEnabled = phase === STATION_ENTRY_PHASES.PLATFORM
        || phase === STATION_ENTRY_PHASES.BOARDING;
    const touchStartYRef = useRef(null);
    const progressTextRef = useRef(null);
    const scenePhaseIndex = Math.max(0, getLineArtPhaseIndex(scenePhase));
    const phaseLabel = STATION_PHASE_LABELS[scenePhase] ?? STATION_PHASE_LABELS.station;

    const updateTargetProgress = useCallback((progressUpdate) => {
        const currentProgress = progressRef.current;
        const nextProgress = clampLineArtProgress(
            typeof progressUpdate === 'function'
                ? progressUpdate(currentProgress)
                : progressUpdate
        );

        progressRef.current = nextProgress;
        if (progressTextRef.current) {
            progressTextRef.current.textContent = (
                `${Math.round(nextProgress * 100).toString().padStart(3, '0')}%`
            );
        }
    }, [progressRef]);

    const moveWithKey = useCallback((key) => {
        if (!controlsEnabled) return;
        updateTargetProgress((current) => getLineArtKeyProgress(current, key));
    }, [controlsEnabled, updateTargetProgress]);

    useEffect(() => {
        phaseSinkRef.current = setScenePhase;

        return () => {
            phaseSinkRef.current = null;
        };
    }, [phaseSinkRef]);

    useEffect(() => {
        const supportedKeys = [
            ...STATION_ENTRY_INPUT.FORWARD_KEYS,
            ...STATION_ENTRY_INPUT.BACKWARD_KEYS,
            'Home',
            'End'
        ];
        const handleKeyDown = (event) => {
            if (!controlsEnabled || !supportedKeys.includes(event.key)) return;
            event.preventDefault();
            moveWithKey(event.key);
        };
        const handleWheel = (event) => {
            if (isHorizontalWheelGesture(event)) return;
            if (!controlsEnabled) return;
            event.preventDefault();
            updateTargetProgress((current) => getLineArtWheelProgress(
                current,
                event.deltaY,
                event.deltaMode,
                window.innerHeight
            ));
        };
        const handleTouchStart = (event) => {
            touchStartYRef.current = event.touches[0]?.clientY ?? null;
        };
        const handleTouchMove = (event) => {
            const currentY = event.touches[0]?.clientY;
            if (touchStartYRef.current === null || currentY === undefined) return;
            if (!controlsEnabled) return;
            event.preventDefault();
            const previousY = touchStartYRef.current;
            updateTargetProgress((current) => (
                getLineArtTouchProgress(current, previousY, currentY)
            ));
            touchStartYRef.current = currentY;
        };
        const handleTouchEnd = () => {
            touchStartYRef.current = null;
        };

        window.addEventListener('keydown', handleKeyDown);
        window.addEventListener('wheel', handleWheel, { passive: false });
        window.addEventListener('touchstart', handleTouchStart, { passive: true });
        window.addEventListener('touchmove', handleTouchMove, { passive: false });
        window.addEventListener('touchend', handleTouchEnd, { passive: true });

        return () => {
            window.removeEventListener('keydown', handleKeyDown);
            window.removeEventListener('wheel', handleWheel);
            window.removeEventListener('touchstart', handleTouchStart);
            window.removeEventListener('touchmove', handleTouchMove);
            window.removeEventListener('touchend', handleTouchEnd);
        };
    }, [controlsEnabled, moveWithKey, updateTargetProgress]);

    return (
        <section
            className="station-entry-overlay"
            data-phase={phase}
            data-scene-phase={scenePhase}
            aria-label="末世列车站台入口"
        >
            <div className="station-entry-overlay__paper" aria-hidden="true" />
            <div className="station-entry-overlay__grain" aria-hidden="true" />
            <div className="station-entry-overlay__frame" aria-hidden="true" />
            <div className="station-entry-overlay__curtain" aria-hidden="true" />

            <header className="station-entry-overlay__header">
                <div className="station-entry-overlay__brand">
                    <strong>{PORTFOLIO_PROFILE.brand}</strong>
                    <span>PORTFOLIO</span>
                </div>
                <div className="station-entry-overlay__study">
                    LINE ART STATION<br />
                    <span>REAL-TIME WEBGL / {qualityTier}</span>
                </div>
            </header>

            <aside className="station-entry-overlay__intro" aria-label="首页介绍">
                <p className="station-entry-overlay__eyebrow">WELCOME TO</p>
                <h1>THE TERMINAL<br />EXPRESS</h1>
                <p className="station-entry-overlay__subhead">INTERACTIVE 3D PORTFOLIO</p>
                <div className="station-entry-overlay__rule" />
                <p className="station-entry-overlay__role">
                    SENIOR FULL-STACK PRODUCT ENGINEER<br />
                    EDTECH / SAAS / AI WORKFLOWS
                </p>
                <p className="station-entry-overlay__body">
                    {PORTFOLIO_PROFILE.name} · {PORTFOLIO_PROFILE.location}<br />
                    近 10 年软件开发经验，<br />
                    将复杂产品构想交付为可运营系统。
                </p>
            </aside>

            <section className="station-entry-overlay__interior-copy" aria-live="polite">
                <span>CAR 01 / PROJECT ARCHIVE</span>
                <strong>WELCOME ABOARD</strong>
                <p>镜头已进入车厢，正在连接项目路线。</p>
            </section>

            <nav className="station-entry-overlay__journey" aria-label="场景进度">
                <button
                    className="station-entry-overlay__board"
                    type="button"
                    onClick={() => moveWithKey('Enter')}
                    disabled={!controlsEnabled}
                >
                    <span>{controlsEnabled ? 'SCROLL TO BEGIN YOUR JOURNEY' : 'BOARDING COMPLETE'}</span>
                    <span className="station-entry-overlay__mouse" aria-hidden="true" />
                </button>
                <ol>
                    {STATION_JOURNEY_STEPS.map(([number, label], index) => (
                        <li
                            key={number}
                            className={index <= scenePhaseIndex ? 'is-active' : undefined}
                        >
                            <span>{number}</span>
                            <small>{label}</small>
                        </li>
                    ))}
                </ol>
            </nav>

            <footer className="station-entry-overlay__footer">
                <span>© 2026 · {PORTFOLIO_PROFILE.name.toUpperCase()}</span>
                <span className="station-entry-overlay__phase">
                    <b>{phaseLabel[0]}</b> / {phaseLabel[1]}
                </span>
                <span ref={progressTextRef}>000%</span>
            </footer>
        </section>
    );
};

export default StationEntryOverlay;
