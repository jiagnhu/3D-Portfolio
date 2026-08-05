import { PORTFOLIO_STUDIO_ITEMS } from '../../../../config/portfolioContent';

export const PLATFORM_CONFIG = Object.freeze({
    engineering: Object.freeze({
        color: '#e2dfd5',
        accentColor: '#807b70',
        icon: '◇',
        label: 'Engineering Note',
        shape: 'monitor'
    }),
    youtube: Object.freeze({
        color: '#FF0000',
        accentColor: '#cc0000',
        icon: '▶',
        label: 'YouTube',
        shape: 'tv'
    }),
    blog: Object.freeze({
        color: '#4A90D9',
        accentColor: '#2d6cb5',
        icon: '📝',
        label: 'Blog',
        shape: 'monitor'
    }),
    tiktok: Object.freeze({
        color: '#00F2EA',
        accentColor: '#FF0050',
        icon: '♪',
        label: 'TikTok',
        shape: 'phone'
    }),
    instagram: Object.freeze({
        color: '#E1306C',
        accentColor: '#C13584',
        icon: '◎',
        label: 'Instagram',
        shape: 'phone'
    }),
    x: Object.freeze({
        color: '#000000',
        accentColor: '#14171A',
        icon: 'X',
        label: 'X',
        shape: 'monitor'
    }),
    linkedin: Object.freeze({
        color: '#0077B5',
        accentColor: '#005E93',
        icon: 'in',
        label: 'LinkedIn',
        shape: 'monitor'
    })
});

// The checked-in fallback contains only portfolio-owner-authored engineering
// notes. It never falls back to the template author's social feeds.
export const CONTENT_DATA = PORTFOLIO_STUDIO_ITEMS;

export const getContentByPlatform = (platform) => {
    if (platform === 'all') return CONTENT_DATA;
    return CONTENT_DATA.filter((item) => item.platform === platform);
};

export const getLatestContent = () => {
    if (CONTENT_DATA.length === 0) return null;
    return [...CONTENT_DATA].sort((a, b) => new Date(b.date) - new Date(a.date))[0];
};
