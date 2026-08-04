const QUALITY_SETTINGS = {
    HIGH: {
        shadows: true,
        wetReflections: true,
        particles: 110,
        steam: true,
        flickerLights: 4,
        bloom: true,
        dpr: [1, 1.6]
    },
    MEDIUM: {
        shadows: true,
        wetReflections: true,
        particles: 55,
        steam: true,
        flickerLights: 3,
        bloom: false,
        dpr: [1, 1.35]
    },
    LOW: {
        shadows: false,
        wetReflections: false,
        particles: 0,
        steam: false,
        flickerLights: 2,
        bloom: false,
        dpr: [1, 1]
    }
};

export const getCinematicQuality = (tier = 'HIGH') => (
    QUALITY_SETTINGS[tier] ?? QUALITY_SETTINGS.HIGH
);

export const getInitialCinematicTier = () => {
    if (typeof window === 'undefined') return 'HIGH';

    const requestedTier = new URLSearchParams(window.location.search)
        .get('quality')
        ?.toUpperCase();
    if (requestedTier && QUALITY_SETTINGS[requestedTier]) return requestedTier;

    const isCompact = window.matchMedia('(max-width: 720px)').matches;
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    return isCompact || prefersReducedMotion ? 'LOW' : 'HIGH';
};
