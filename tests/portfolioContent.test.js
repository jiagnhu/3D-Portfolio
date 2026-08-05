import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const readSource = (relativePath) => readFile(path.join(projectRoot, relativePath), 'utf8');
const escapeRegExp = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

let content = {};
try {
    content = await import('../src/config/portfolioContent.js');
} catch {
    // RED phase: the centralized portfolio content module does not exist yet.
}

const gallerySource = await readSource('src/components/canvas/rooms/Gallery/GalleryRoom.jsx');
const studioSource = await readSource('src/components/canvas/rooms/Studio/contentData.js');
const aboutSource = await readSource('src/components/canvas/rooms/About/InfiniteSkyManager.jsx');
const contactSource = await readSource('src/components/canvas/rooms/Contact/ContactRoom.jsx');
const contactFormSource = await readSource('src/components/canvas/rooms/Contact/MessagePaper.jsx');
const metaSource = await readSource('src/hooks/useDocumentMeta.js');
const entrySource = await readSource('src/components/dom/StationEntryOverlay.jsx');
const indexSource = await readSource('index.html');
const seoPluginSource = await readSource('seo-plugin.js');
const heroSource = await readSource('src/components/canvas/corridor/HeroText.jsx');
const aboutRoomSource = await readSource('src/components/canvas/rooms/About/AboutRoom.jsx');
const achievementSource = await readSource('src/context/AchievementsContext.jsx');
const headersSource = await readSource('public/_headers');
const robotsSource = await readSource('public/robots.txt');
const sitemapSource = await readSource('public/sitemap.xml');
const paperMaterialSource = await readSource('src/components/canvas/rooms/Gallery/PaperMaterial.jsx');
const globalOverlaySource = await readSource('src/components/ui/GlobalOverlay.jsx');
const screenReaderSource = await readSource('src/components/ui/ScreenReaderOverlay.jsx');
const texturePreloadSource = await readSource('src/config/texturePreloadList.js');

test('defines YiKai Tang and JH as the portfolio identity', () => {
    assert.equal(content.PORTFOLIO_PROFILE?.name, 'YiKai Tang');
    assert.equal(content.PORTFOLIO_PROFILE?.nameZh, '唐亿开');
    assert.equal(content.PORTFOLIO_PROFILE?.brand, 'JH');
    assert.equal(content.PORTFOLIO_PROFILE?.location, 'Shenzhen, China');
    assert.equal(content.PORTFOLIO_PROFILE?.timezone, 'Asia/Shanghai (UTC+8)');
});

test('ships the four confirmed case studies in carriage order', () => {
    assert.deepEqual(
        content.PORTFOLIO_PROJECTS?.map(({ id, title }) => ({ id, title })),
        [
            { id: 'raneen-village', title: 'RANEEN VILLAGE' },
            { id: 'clever-panda', title: 'CLEVER PANDA' },
            { id: 'paperflow', title: 'PAPERFLOW' },
            { id: 'bookfooked', title: 'BOOKFOOKED / BOOKMARKS V2' }
        ]
    );
    assert.equal(content.PORTFOLIO_PROJECTS?.[0]?.url, 'https://raneenvillage.com/');
    assert.equal(content.PORTFOLIO_PROJECTS?.[1]?.url, 'https://mvp.cleverpandabookclub.com/');
    assert.equal(content.PORTFOLIO_PROJECTS?.[2]?.url, 'https://paperflow.tangyikai.top/login?redirect=/');
    assert.equal(content.PORTFOLIO_PROJECTS?.[3]?.url, 'https://bookfooked.com/');
});

test('records the confirmed website, professional contacts, education, and employment dates', () => {
    assert.equal(content.PORTFOLIO_PROFILE?.website, 'https://portfolio.tangyikai.top');
    assert.equal(content.PORTFOLIO_META?.siteUrl, 'https://portfolio.tangyikai.top');
    assert.equal(content.PORTFOLIO_CONTACT?.email, 'tyk954903159@gmail.com');
    assert.equal(content.PORTFOLIO_CONTACT?.linkedin, 'https://www.linkedin.com/in/%E4%BA%BF%E5%BC%80-%E5%94%90-8b079b226/');
    assert.equal(content.PORTFOLIO_CONTACT?.upwork, 'https://www.upwork.com/freelancers/~0146027b6450268d97?mp_source=share');
    assert.equal(content.PORTFOLIO_EDUCATION?.[0]?.degree, 'Bachelor of Computer Applications');
    assert.equal(content.PORTFOLIO_EXPERIENCE?.[0]?.period, '2019.10–2025.09');
    assert.equal(content.PORTFOLIO_CONTACT?.facebook, null);
    assert.equal(content.PORTFOLIO_CONTACT?.instagram, null);
});

test('records the three confirmed personal achievements without inventing dates or institutions', async () => {
    assert.deepEqual(
        content.PORTFOLIO_AWARDS?.map(({ id, category, period, result, date }) => ({
            id,
            category,
            period,
            result,
            date
        })),
        [
            {
                id: 'paper-spinning-top-invention',
                category: 'innovation',
                period: 'High School',
                result: 'Invention & Creativity Award',
                date: null
            },
            {
                id: 'high-school-basketball-first-prize',
                category: 'basketball',
                period: 'High School',
                result: 'Team First Prize',
                date: null
            },
            {
                id: 'university-badminton-mixed-doubles-first-prize',
                category: 'badminton',
                period: 'University',
                result: 'Mixed Doubles First Prize',
                date: null
            }
        ]
    );

    for (const award of content.PORTFOLIO_AWARDS || []) {
        assert.equal(award.url, null);
        assert.ok(award.description.length >= 100);
        assert.match(award.image, /^\/textures\/about\/achievements\/[a-z0-9-]+\.svg$/);
        assert.match(aboutSource, new RegExp(escapeRegExp(award.image)));
        assert.match(texturePreloadSource, new RegExp(escapeRegExp(award.image)));
        await readFile(path.join(projectRoot, 'public', award.image));
    }

    assert.match(aboutSource, /ACHIEVEMENTS/);
    assert.match(aboutSource, /INNOVATION/);
    assert.match(aboutSource, /BASKETBALL/);
    assert.match(aboutSource, /BADMINTON/);
    assert.match(globalOverlaySource, /item\.description/);
    assert.doesNotMatch(globalOverlaySource, /content\.url \|\| '#'/);
});

test('ships four original Studio engineering notes without invented external links', () => {
    assert.deepEqual(
        content.PORTFOLIO_STUDIO_ITEMS?.map(({ id, title }) => ({ id, title })),
        [
            { id: 'paperflow-ai-workflow', title: 'PAPERFLOW AI WRITING WORKFLOW' },
            { id: 'multi-role-edtech-architecture', title: 'MULTI-ROLE EDTECH SAAS ARCHITECTURE' },
            { id: 'mvp-delivery-method', title: 'THE 2–6 WEEK MVP DELIVERY METHOD' },
            { id: 'reliable-background-jobs', title: 'RELIABLE BACKGROUND JOB SYSTEMS' }
        ]
    );

    for (const item of content.PORTFOLIO_STUDIO_ITEMS || []) {
        assert.equal(item.platform, 'engineering');
        assert.equal(item.device, 'monitor');
        assert.equal(item.url, null);
        assert.ok(item.description.length >= 120);
        assert.match(item.frontTexture, /^\/textures\/studio\/notes\/[a-z0-9-]+\.webp$/);
        assert.match(item.paintedFrontTexture, /^\/textures\/studio\/notes\/[a-z0-9-]+-painted\.webp$/);
    }
});

test('ships both sketch and painted textures for every Studio note', async () => {
    for (const item of content.PORTFOLIO_STUDIO_ITEMS || []) {
        await readFile(path.join(projectRoot, 'public', item.frontTexture));
        await readFile(path.join(projectRoot, 'public', item.paintedFrontTexture));
    }
});

test('does not render an invalid external action for an internal Studio note', () => {
    assert.match(globalOverlaySource, /content\.url\s*&&\s*\(/);
});

test('describes Studio as an engineering-note archive to assistive technology', () => {
    assert.match(screenReaderSource, /engineering notes/i);
    assert.doesNotMatch(screenReaderSource, /articles and videos have not been added yet/i);
});

test('exposes the confirmed professional profiles as active contact links', () => {
    assert.deepEqual(content.PORTFOLIO_CONTACT?.links, [
        {
            id: 'github',
            label: 'GITHUB',
            url: 'https://github.com/jiagnhu'
        },
        {
            id: 'linkedin',
            label: 'LINKEDIN',
            url: 'https://www.linkedin.com/in/%E4%BA%BF%E5%BC%80-%E5%94%90-8b079b226/'
        },
        {
            id: 'upwork',
            label: 'UPWORK',
            url: 'https://www.upwork.com/freelancers/~0146027b6450268d97?mp_source=share'
        }
    ]);
});

test('feeds existing rooms from the centralized content instead of template-author fallbacks', () => {
    assert.match(gallerySource, /PORTFOLIO_PROJECTS/);
    assert.doesNotMatch(gallerySource, /FALLBACK_PROJECTS/);
    assert.match(studioSource, /PORTFOLIO_STUDIO_ITEMS/);
    assert.match(aboutSource, /PORTFOLIO_PROFILE/);
    assert.match(contactSource, /PORTFOLIO_CONTACT/);
});

test('uses YiKai Tang portrait artwork in the About intro and preloads the texture', async () => {
    const portraitPath = '/textures/about/yikai-tang-portrait-sketch.webp';

    assert.match(aboutSource, new RegExp(escapeRegExp(portraitPath)));
    assert.match(texturePreloadSource, new RegExp(escapeRegExp(portraitPath)));
    await readFile(path.join(projectRoot, 'public', portraitPath));
});

test('renders the two Journey cards as illustrated, clickable experience records', async () => {
    const featuredExperience = [
        content.PORTFOLIO_EXPERIENCE?.[0],
        content.PORTFOLIO_EXPERIENCE?.[2]
    ];

    for (const experience of featuredExperience) {
        assert.ok(experience?.id);
        assert.match(experience.image, /^\/textures\/about\/experience\/[a-z0-9-]+\.webp$/);
        assert.ok(experience.detailSummary.length >= 180);
        assert.ok(experience.highlights.length >= 4);
        assert.ok(experience.technologies.length >= 4);
        assert.match(texturePreloadSource, new RegExp(escapeRegExp(experience.image)));
        await readFile(path.join(projectRoot, 'public', experience.image));
    }

    assert.match(aboutSource, /const ExperienceCard/);
    assert.match(aboutSource, /useLoader\(THREE\.TextureLoader, experience\.image\)/);
    assert.match(aboutSource, /layout: 'experience_detail'/);
    assert.match(aboutSource, /onClick=\{handleClick\}/);
    assert.match(aboutSource, /CLICK TO VIEW THE FULL JOURNEY/);
    assert.match(globalOverlaySource, /What I contributed/);
    assert.match(globalOverlaySource, /Working context/);
    assert.match(screenReaderSource, /Professional Experience/);
});

test('removes active template-author identity and contact details', () => {
    const activeIdentitySources = [
        gallerySource,
        studioSource,
        aboutSource,
        contactSource,
        contactFormSource,
        metaSource,
        entrySource,
        indexSource,
        seoPluginSource,
        heroSource,
        aboutRoomSource,
        achievementSource,
        headersSource,
        robotsSource,
        sitemapSource
    ].join('\n');

    assert.doesNotMatch(activeIdentitySources, /Tomasz|ITom|itomdev\.com|ITomPoland/i);
    assert.doesNotMatch(activeIdentitySources, /tomszma12@gmail\.com/i);
    assert.doesNotMatch(activeIdentitySources, /tomasz-szmajda|instagram\.com\/itom\.dev/i);
});

test('build-time SEO and llms output use the same verified portfolio content', () => {
    assert.match(seoPluginSource, /PORTFOLIO_PROFILE/);
    assert.match(seoPluginSource, /PORTFOLIO_PROJECTS/);
    assert.match(seoPluginSource, /PORTFOLIO_CONTACT/);
    assert.doesNotMatch(seoPluginSource, /createClient|projectId:\s*['"]/);
});

test('keeps rollback UI, storage keys, and deployment metadata free of the old brand', () => {
    assert.match(heroSource, /PORTFOLIO_PROFILE/);
    assert.match(achievementSource, /jh_achievements/);
    assert.doesNotMatch(headersSource, /portfolio-itom|itomdev/i);
    assert.doesNotMatch(robotsSource, /itomdev/i);
    assert.doesNotMatch(sitemapSource, /itomdev/i);
});

test('uses complete raster card pairs for every generated project cover', async () => {
    for (const project of content.PORTFOLIO_PROJECTS || []) {
        assert.match(project.front, /^\/textures\/gallery\/projects\/[a-z0-9-]+\.webp$/);
        assert.match(project.painted, /^\/textures\/gallery\/projects\/[a-z0-9-]+-painted\.webp$/);

        await readFile(path.join(projectRoot, 'public', project.front));
        await readFile(path.join(projectRoot, 'public', project.painted));
    }
});

test('falls back to the sketch texture when a painted card texture is unavailable', () => {
    assert.match(paperMaterialSource, /props\.mapPainted\s*\|\|\s*map\s*\|\|\s*null/);
});
