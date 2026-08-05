# Carriage Artwork and Zodiac Passengers Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add three to five clickable wall artworks and eight to twelve varied zodiac-headed comic passengers to each FULL-detail train carriage, with deterministic LOW-detail reduction and an image-only original-color viewer.

**Architecture:** Pure artwork and passenger configuration modules derive deterministic, clearance-checked content from the current carriage config. Manager-owned atlases and shared Three.js resources feed batched passenger and wall-art layers inside the existing `CarriageMotionRig`; only the artwork batch raycasts. The existing `SceneContext` overlay contract opens a dedicated image viewer, while `Experience` temporarily gates existing train input without changing route or camera state.

**Tech Stack:** React 19, React Three Fiber 9, Drei 10, Three.js 0.182, Sharp 0.34, JavaScript ES modules, Node test runner, Sass, Vite 7.

**Approved Design:** `docs/superpowers/specs/2026-08-05-carriage-artwork-zodiac-passengers-design.md` at commit `ad6c498`.

## Global Constraints

- Use Node `^20.19.0 || >=22.12.0`, matching `package.json`.
- Preserve the current camera path, route progress, scroll feel, `TrainJourneyController`, side-door and connection-door behavior, rooms, audio, floor, moving windows, outside environment, and train rollback flag.
- Keep the approved monochrome paper-and-ink carriage language; artwork thumbnails are monochrome and the viewer alone displays local original color.
- FULL renders 8–12 passengers and 3–5 artworks; LOW renders 4–6 static passengers and 2–3 artworks.
- Known destinations calculate theme-linked passengers with `clamp(round(passengerCount * 0.3), 2, 4)` in FULL and `clamp(round(passengerCount * 0.3), 1, 2)` in LOW.
- Zodiac animals are repeatable character families. Adjacent seats may not repeat the same zodiac, age, outfit, and pose tuple.
- Every destination carriage keeps exactly one matching project-owned theme poster. Later route carriages use cultural artwork only.
- All rendered wall images are clickable; passengers remain decorative and must use disabled raycasts.
- Reuse the existing `SceneContext` overlay state. Do not add a second modal store, camera controller, route controller, light, post-processing pass, GLB, audio, room interaction, dialogue, or runtime network request.
- Public-domain paintings, generated theme posters, generated calligraphy, and both atlases are committed local assets. Runtime code never fetches them remotely.
- FULL adds no more than 10 draw calls for artwork/passengers and no more than 22 furnishing draw calls in total. LOW adds no more than 5 and 11 respectively.
- At most one passenger per carriage is animated in the first implementation, which remains inside the approved maximum of two. LOW animates none.
- Existing straps and the optional passenger share exactly one furnishing `useFrame` callback per carriage. Do not allocate Geometry, Material, Texture, Vector, Matrix, Quaternion, arrays, or objects inside it.
- Every production task follows RED → GREEN, runs its focused tests, and commits only the paths listed for that task.
- Preserve unrelated tracked and untracked work. Never stage `.superpowers/` visual-companion files.

## File Map

- Create `scripts/prepareCarriageVisualAssets.mjs`: one-time local artwork, thumbnail, atlas, theme-poster, calligraphy, and zodiac-head asset builder.
- Create `src/config/carriageArtworkCatalog.js`: immutable artwork metadata, paths, rights, attribution, and atlas cells.
- Create `src/config/carriageArtworkConfig.js`: deterministic artwork selection and validated wall placements.
- Create `src/config/carriagePassengerConfig.js`: deterministic zodiac people, seat assignment, theme weighting, poses, and budgets.
- Modify `src/utils/trainCarriageGeometry.js`: share seat-bay and seat-anchor geometry with the passenger generator.
- Modify `src/components/canvas/train/TrainCarriage.jsx`: consume shared seat-bay positions without changing the existing seat render.
- Create `src/components/canvas/train/carriageAtlasMaterial.js`: atlas-aware shader material factory.
- Modify `src/components/canvas/train/carriageFurnishingResources.js`: own/dispose art atlas, zodiac atlas, plane geometry, and atlas materials.
- Create `src/components/canvas/train/AtlasInstanceBatch.jsx`: shared instanced atlas planes with optional per-instance selection.
- Create `src/components/canvas/train/passengerGeometry.js`: expand a character config into box primitives and one head card.
- Create `src/components/canvas/train/CarriagePassengerLayer.jsx`: static batches plus one optional animated passenger root.
- Modify `src/components/canvas/train/SharedCarriageFixtures.jsx`: accept parent-owned strap refs and remove its local frame callback.
- Create `src/components/canvas/train/CarriageWallArtLayer.jsx`: batched clickable frames and monochrome atlas images.
- Modify `src/components/canvas/train/CarriageFurnishingLayer.jsx`: compose fixtures, traces, theme, passengers, artwork, and the single motion callback.
- Create `src/components/ui/CarriageArtworkViewer.jsx`: accessible image-only viewer with local fallback.
- Create `src/styles/CarriageArtworkViewer.scss`: responsive viewer styling.
- Modify `src/components/ui/GlobalOverlay.jsx`: delegate `carriage-artwork` content to the isolated viewer.
- Modify `src/context/SceneContext.jsx`: register active artwork controls for the screen-reader overlay without adding modal state.
- Modify `src/components/ui/TrainRouteScreenReaderOverlay.jsx`: expose active artwork buttons and names.
- Modify `src/components/canvas/Experience.jsx`: gate existing scroll/parallax while the artwork viewer is open.
- Modify `tests/carriageFurnishingResources.test.js`, `tests/carriageFurnishingComponents.test.js`, and `tests/trainCarriage.test.js`: extend existing lifecycle and integration assertions.
- Create `tests/carriageArtworkCatalog.test.js`, `tests/carriageArtworkConfig.test.js`, `tests/carriagePassengerConfig.test.js`, `tests/carriagePassengerComponents.test.js`, and `tests/carriageArtworkInteraction.test.js`.
- Create `docs/evidence/carriage-artwork-zodiac-passengers/README.md`: final automated and visual acceptance record.

---

### Task 1: Local Artwork Catalog and Visual Asset Pipeline

**Files:**
- Create: `scripts/prepareCarriageVisualAssets.mjs`
- Create: `src/config/carriageArtworkCatalog.js`
- Create: `tests/carriageArtworkCatalog.test.js`
- Create: `public/textures/train/artwork/original/*.webp`
- Create: `public/textures/train/artwork/thumbs/*.webp`
- Create: `public/textures/train/artwork/carriage-artwork-atlas.webp`
- Create: `public/textures/train/passengers/zodiac-head-atlas.webp`
- Create: `public/textures/train/artwork/LICENSES.md`

**Interfaces:**
- Produces: `CARRIAGE_ARTWORK_ATLAS_PATH`, `ZODIAC_HEAD_ATLAS_PATH`, `CARRIAGE_ARTWORK_CATALOG`, `CARRIAGE_THEME_ARTWORK_BY_ROOM`, and `getCarriageArtworkById(id)`.
- Artwork shape: `{ id, kind, title, creator, date, rights, sourceUrl, originalPath, thumbnailPath, atlasRect, aspectRatio }`.
- Atlas coordinates use `[uOffset, vOffset, uScale, vScale]`; the artwork atlas is a 4×4 grid and the zodiac atlas is a 6×6 grid.

- [ ] **Step 1: Write the failing catalog and asset tests**

Create `tests/carriageArtworkCatalog.test.js`:

```js
import test from 'node:test';
import assert from 'node:assert/strict';
import { access, stat } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

import {
    CARRIAGE_ARTWORK_ATLAS_PATH,
    CARRIAGE_ARTWORK_CATALOG,
    CARRIAGE_THEME_ARTWORK_BY_ROOM,
    ZODIAC_HEAD_ATLAS_PATH,
    getCarriageArtworkById
} from '../src/config/carriageArtworkCatalog.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const localPath = (publicPath) => path.join(root, 'public', publicPath.replace(/^\//, ''));

test('defines four theme posters, eight paintings, and four calligraphy works', () => {
    assert.equal(CARRIAGE_ARTWORK_CATALOG.length, 16);
    assert.equal(CARRIAGE_ARTWORK_CATALOG.filter(({ kind }) => kind === 'theme').length, 4);
    assert.equal(CARRIAGE_ARTWORK_CATALOG.filter(({ kind }) => kind === 'painting').length, 8);
    assert.equal(CARRIAGE_ARTWORK_CATALOG.filter(({ kind }) => kind === 'calligraphy').length, 4);
    assert.deepEqual(Object.keys(CARRIAGE_THEME_ARTWORK_BY_ROOM).sort(), [
        'about', 'contact', 'gallery', 'studio'
    ]);
});

test('keeps every production artwork local, attributable, and rights-approved', async () => {
    for (const artwork of CARRIAGE_ARTWORK_CATALOG) {
        assert.ok(['project-owned', 'public-domain'].includes(artwork.rights), artwork.id);
        assert.ok(artwork.sourceUrl.length > 0, artwork.id);
        assert.equal(artwork.atlasRect.length, 4, artwork.id);
        assert.equal(getCarriageArtworkById(artwork.id), artwork);
        await access(localPath(artwork.originalPath));
        await access(localPath(artwork.thumbnailPath));

        const metadata = await sharp(localPath(artwork.originalPath)).metadata();
        assert.ok(Math.max(metadata.width, metadata.height) <= 1600, artwork.id);
        assert.ok((await stat(localPath(artwork.originalPath))).size <= 350 * 1024, artwork.id);
    }
});

test('builds bounded local artwork and zodiac atlases', async () => {
    const artworkAtlas = await sharp(localPath(CARRIAGE_ARTWORK_ATLAS_PATH)).metadata();
    const zodiacAtlas = await sharp(localPath(ZODIAC_HEAD_ATLAS_PATH)).metadata();
    assert.deepEqual([artworkAtlas.width, artworkAtlas.height], [2048, 2048]);
    assert.deepEqual([zodiacAtlas.width, zodiacAtlas.height], [1536, 1536]);
});
```

- [ ] **Step 2: Run the focused test and verify RED**

Run:

```bash
node --test tests/carriageArtworkCatalog.test.js
```

Expected: FAIL with `ERR_MODULE_NOT_FOUND` for `carriageArtworkCatalog.js`.

- [ ] **Step 3: Add the immutable production catalog**

Create `src/config/carriageArtworkCatalog.js`:

```js
export const CARRIAGE_ARTWORK_ATLAS_PATH = '/textures/train/artwork/carriage-artwork-atlas.webp';
export const ZODIAC_HEAD_ATLAS_PATH = '/textures/train/passengers/zodiac-head-atlas.webp';

const atlasRect = (index) => Object.freeze([
    (index % 4) / 4,
    1 - ((Math.floor(index / 4) + 1) / 4),
    0.25,
    0.25
]);

const entry = (item, index) => Object.freeze({
    ...item,
    rights: item.rights ?? 'public-domain',
    originalPath: `/textures/train/artwork/original/${item.id}.webp`,
    thumbnailPath: `/textures/train/artwork/thumbs/${item.id}.webp`,
    atlasRect: atlasRect(index)
});

const ITEMS = [
    { id: 'theme-gallery', kind: 'theme', title: 'Gallery Project Contact Sheet', creator: 'YiKai Tang', date: '2026', rights: 'project-owned', sourceUrl: 'local:portfolio-content/gallery', aspectRatio: 1.45 },
    { id: 'theme-studio', kind: 'theme', title: 'Studio Systems Diagram', creator: 'YiKai Tang', date: '2026', rights: 'project-owned', sourceUrl: 'local:portfolio-content/studio', aspectRatio: 1.45 },
    { id: 'theme-about', kind: 'theme', title: 'About Journey Map', creator: 'YiKai Tang', date: '2026', rights: 'project-owned', sourceUrl: 'local:portfolio-content/about', aspectRatio: 1.45 },
    { id: 'theme-contact', kind: 'theme', title: 'Contact Signal Board', creator: 'YiKai Tang', date: '2026', rights: 'project-owned', sourceUrl: 'local:portfolio-content/contact', aspectRatio: 1.45 },
    { id: 'mona-lisa', kind: 'painting', title: 'Mona Lisa', creator: 'Leonardo da Vinci', date: 'c. 1503–1519', sourceUrl: 'https://commons.wikimedia.org/wiki/File:Mona_Lisa,_by_Leonardo_da_Vinci,_from_C2RMF.jpg', aspectRatio: 0.68 },
    { id: 'girl-with-pearl-earring', kind: 'painting', title: 'Girl with a Pearl Earring', creator: 'Johannes Vermeer', date: 'c. 1665', sourceUrl: 'https://commons.wikimedia.org/wiki/File:Girl_with_a_Pearl_Earring.jpg', aspectRatio: 0.85 },
    { id: 'impression-sunrise', kind: 'painting', title: 'Impression, Sunrise', creator: 'Claude Monet', date: '1872', sourceUrl: 'https://commons.wikimedia.org/wiki/File:Monet_-_Impression,_Sunrise.jpg', aspectRatio: 1.29 },
    { id: 'starry-night', kind: 'painting', title: 'The Starry Night', creator: 'Vincent van Gogh', date: '1889', sourceUrl: 'https://commons.wikimedia.org/wiki/File:Starry_Night.webp', aspectRatio: 1.25 },
    { id: 'great-wave', kind: 'painting', title: 'The Great Wave off Kanagawa', creator: 'Katsushika Hokusai', date: 'c. 1830–1832', sourceUrl: 'https://commons.wikimedia.org/wiki/File:The_Great_Wave_off_Kanagawa_LACMA_M.81.91.2_(1_of_2).jpg', aspectRatio: 1.49 },
    { id: 'the-scream', kind: 'painting', title: 'The Scream', creator: 'Edvard Munch', date: '1893', sourceUrl: 'https://commons.wikimedia.org/wiki/File:Skrik_1893.jpg', aspectRatio: 0.74 },
    { id: 'qingming-river', kind: 'painting', title: 'Along the River During the Qingming Festival — Bridge Detail', creator: 'Zhang Zeduan', date: '12th century', sourceUrl: 'https://commons.wikimedia.org/wiki/File:Along_the_River_During_the_Qingming_Festival_(detail_of_original).jpg', aspectRatio: 2 },
    { id: 'thousand-li', kind: 'painting', title: 'A Thousand Li of Rivers and Mountains — Section 1', creator: 'Wang Ximeng', date: '1113', sourceUrl: 'https://commons.wikimedia.org/wiki/File:A_Thousand_Li_of_Rivers_and_Mountains_Section_1.jpg', aspectRatio: 3.35 },
    { id: 'calligraphy-lanting', kind: 'calligraphy', title: '群贤毕至，少长咸集', creator: 'Local typeset from Wang Xizhi text', date: '353', sourceUrl: 'https://zh.wikisource.org/wiki/蘭亭集序', aspectRatio: 1.6 },
    { id: 'calligraphy-wangwei', kind: 'calligraphy', title: '行到水穷处，坐看云起时', creator: 'Local typeset from Wang Wei text', date: 'Tang dynasty', sourceUrl: 'https://zh.wikisource.org/wiki/終南別業', aspectRatio: 1.6 },
    { id: 'calligraphy-libi', kind: 'calligraphy', title: '长风破浪会有时，直挂云帆济沧海', creator: 'Local typeset from Li Bai text', date: 'Tang dynasty', sourceUrl: 'https://zh.wikisource.org/wiki/行路難三首', aspectRatio: 1.6 },
    { id: 'calligraphy-lisao', kind: 'calligraphy', title: '路漫漫其修远兮，吾将上下而求索', creator: 'Local typeset from Qu Yuan text', date: 'Warring States period', sourceUrl: 'https://zh.wikisource.org/wiki/離騷', aspectRatio: 1.6 }
];

export const CARRIAGE_ARTWORK_CATALOG = Object.freeze(ITEMS.map(entry));
export const CARRIAGE_THEME_ARTWORK_BY_ROOM = Object.freeze({
    gallery: 'theme-gallery',
    studio: 'theme-studio',
    about: 'theme-about',
    contact: 'theme-contact'
});

const ARTWORK_BY_ID = new Map(CARRIAGE_ARTWORK_CATALOG.map((item) => [item.id, item]));
export const getCarriageArtworkById = (id) => ARTWORK_BY_ID.get(id) ?? null;
```

- [ ] **Step 4: Add and run the one-time local asset builder**

Create `scripts/prepareCarriageVisualAssets.mjs` with the complete source and generation logic below:

```js
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

import {
    PORTFOLIO_CONTACT,
    PORTFOLIO_EDUCATION,
    PORTFOLIO_EXPERIENCE,
    PORTFOLIO_PROFILE,
    PORTFOLIO_PROJECTS,
    PORTFOLIO_STUDIO_ITEMS
} from '../src/config/portfolioContent.js';
import { CARRIAGE_ARTWORK_CATALOG } from '../src/config/carriageArtworkCatalog.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const artworkRoot = path.join(root, 'public/textures/train/artwork');
const originalRoot = path.join(artworkRoot, 'original');
const thumbRoot = path.join(artworkRoot, 'thumbs');
const passengerRoot = path.join(root, 'public/textures/train/passengers');
const MAX_BYTES = 350 * 1024;
const CALLIGRAPHY_FONT_URL = 'https://raw.githubusercontent.com/google/fonts/main/ofl/mashanzheng/MaShanZheng-Regular.ttf';

const DOWNLOADS = {
    'mona-lisa': 'https://commons.wikimedia.org/wiki/Special:Redirect/file/Mona_Lisa%2C_by_Leonardo_da_Vinci%2C_from_C2RMF.jpg?width=1600',
    'girl-with-pearl-earring': 'https://commons.wikimedia.org/wiki/Special:Redirect/file/Girl_with_a_Pearl_Earring.jpg?width=1600',
    'impression-sunrise': 'https://commons.wikimedia.org/wiki/Special:Redirect/file/Monet_-_Impression%2C_Sunrise.jpg?width=1600',
    'starry-night': 'https://commons.wikimedia.org/wiki/Special:Redirect/file/Starry_Night.webp?width=1600',
    'great-wave': 'https://commons.wikimedia.org/wiki/Special:Redirect/file/The_Great_Wave_off_Kanagawa_LACMA_M.81.91.2_%281_of_2%29.jpg?width=1600',
    'the-scream': 'https://commons.wikimedia.org/wiki/Special:Redirect/file/Skrik_1893.jpg?width=1600',
    'qingming-river': 'https://commons.wikimedia.org/wiki/Special:Redirect/file/Along_the_River_During_the_Qingming_Festival_%28detail_of_original%29.jpg?width=1600',
    'thousand-li': 'https://commons.wikimedia.org/wiki/Special:Redirect/file/A_Thousand_Li_of_Rivers_and_Mountains_Section_1.jpg?width=1600'
};

const escapeXml = (value) => String(value)
    .replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');

const posterSvg = (title, detail, accent) => Buffer.from(`
<svg xmlns="http://www.w3.org/2000/svg" width="1600" height="1100" viewBox="0 0 1600 1100">
  <rect width="1600" height="1100" fill="#eee9df"/>
  <path d="M80 160H1520M80 930H1520M210 80V1020M1390 80V1020" stroke="#1a1a1a" stroke-width="18" fill="none"/>
  <circle cx="1220" cy="310" r="190" fill="${accent}" opacity="0.78"/>
  <path d="M300 650C520 380 720 850 1010 520S1370 610 1460 390" stroke="#1a1a1a" stroke-width="30" fill="none"/>
  <text x="290" y="290" font-family="Arial, sans-serif" font-weight="700" font-size="108" fill="#111">${escapeXml(title)}</text>
  <text x="290" y="780" font-family="Arial, sans-serif" font-size="42" fill="#111">${escapeXml(detail.slice(0, 120))}</text>
  <text x="290" y="860" font-family="Arial, sans-serif" font-size="34" fill="#333">TERMINAL EXPRESS / PROJECT CARRIAGE</text>
</svg>`);

const themeInput = (id) => ({
    'theme-gallery': posterSvg('GALLERY', PORTFOLIO_PROJECTS.map(({ title }) => title).join(' / '), '#da5d45'),
    'theme-studio': posterSvg('STUDIO', PORTFOLIO_STUDIO_ITEMS.map(({ title }) => title).join(' / '), '#3c78a8'),
    'theme-about': posterSvg('ABOUT', `${PORTFOLIO_PROFILE.name} / ${PORTFOLIO_EDUCATION[0].period} / ${PORTFOLIO_EXPERIENCE[0].period}`, '#4f9272'),
    'theme-contact': posterSvg('CONTACT', PORTFOLIO_CONTACT.links.map(({ label }) => label).join(' / '), '#c48b35')
}[id]);

const calligraphyInput = (text, fontBase64) => Buffer.from(`
<svg xmlns="http://www.w3.org/2000/svg" width="1600" height="1000" viewBox="0 0 1600 1000">
  <style>@font-face { font-family: CarriageCalligraphy; src: url(data:font/ttf;base64,${fontBase64}) format('truetype'); }</style>
  <rect width="1600" height="1000" fill="#e8d8b8"/>
  <path d="M100 110H1500V890H100Z" fill="#f4ead5" stroke="#472d22" stroke-width="18"/>
  <path d="M180 180C430 240 1180 120 1420 240M180 810C560 700 1030 890 1420 760" stroke="#a88662" stroke-width="14" fill="none" opacity="0.55"/>
  <text x="800" y="555" text-anchor="middle" font-family="CarriageCalligraphy" font-size="${text.length > 14 ? 96 : 126}" fill="#17120f">${escapeXml(text)}</text>
  <circle cx="1370" cy="760" r="52" fill="#9e2c27" opacity="0.88"/>
</svg>`);

const download = async (url) => {
    const response = await fetch(url, { headers: { 'User-Agent': 'portfolio-itom-local-asset-builder/1.0' } });
    if (!response.ok) throw new Error(`Artwork download failed: ${response.status} ${url}`);
    return Buffer.from(await response.arrayBuffer());
};

const boundedWebp = async (input, destination) => {
    let output;
    for (const size of [1600, 1440, 1280, 1120]) {
        for (const quality of [82, 76, 70, 64, 58]) {
            output = await sharp(input)
                .resize({ width: size, height: size, fit: 'inside', withoutEnlargement: true })
                .webp({ quality, effort: 6 })
                .toBuffer();
            if (output.length <= MAX_BYTES) break;
        }
        if (output.length <= MAX_BYTES) break;
    }
    if (output.length > MAX_BYTES) throw new Error(`Unable to compress ${destination} below ${MAX_BYTES} bytes`);
    await writeFile(destination, output);
    return output;
};

const HEAD_FEATURES = [
    '<circle cx="74" cy="72" r="34"/><circle cx="182" cy="72" r="34"/>',
    '<path d="M68 90L26 34Q75 32 96 70M188 90L230 34Q181 32 160 70"/>',
    '<path d="M70 86L45 35 104 67M186 86L211 35 152 67"/><path d="M92 88L105 126M128 80V126M164 88L151 126"/>',
    '<path d="M78 86L62 4Q105 28 107 76M178 86L194 4Q151 28 149 76"/>',
    '<path d="M78 82Q36 34 58 12L103 73M178 82Q220 34 198 12L153 73"/>',
    '<path d="M80 80Q128 28 176 80"/><path d="M118 154L128 180 138 154"/>',
    '<path d="M82 77L63 18 110 68M174 77L193 18 146 68"/><path d="M100 140Q128 172 156 140"/>',
    '<path d="M82 82Q34 45 55 17Q91 24 106 72M174 82Q222 45 201 17Q165 24 150 72"/>',
    '<circle cx="67" cy="106" r="38"/><circle cx="189" cy="106" r="38"/>',
    '<path d="M86 73Q90 15 128 43Q166 15 170 73"/><path d="M106 36L128 5 150 36"/>',
    '<path d="M82 80Q35 40 51 117L105 87M174 80Q221 40 205 117L151 87"/>',
    '<path d="M82 80L56 39 108 70M174 80L200 39 148 70"/><ellipse cx="128" cy="142" rx="45" ry="30"/>'
];

const zodiacHeadSvg = (signIndex, expressionIndex) => {
    const mouths = ['M105 154Q128 172 151 154', 'M108 164H148', 'M105 166Q128 146 151 166'];
    return Buffer.from(`
    <svg xmlns="http://www.w3.org/2000/svg" width="256" height="256" viewBox="0 0 256 256">
      <g fill="#f4f1e8" stroke="#111" stroke-width="10" stroke-linejoin="round">${HEAD_FEATURES[signIndex]}</g>
      <path d="M55 112Q55 55 128 55T201 112V164Q190 224 128 232Q66 224 55 164Z" fill="#f4f1e8" stroke="#111" stroke-width="10"/>
      <circle cx="99" cy="128" r="8" fill="#111"/><circle cx="157" cy="128" r="8" fill="#111"/>
      <path d="${mouths[expressionIndex]}" fill="none" stroke="#111" stroke-width="8" stroke-linecap="round"/>
    </svg>`);
};

await Promise.all([originalRoot, thumbRoot, passengerRoot].map((directory) => mkdir(directory, { recursive: true })));
const calligraphyFontBase64 = (await download(CALLIGRAPHY_FONT_URL)).toString('base64');
const atlasParts = [];

for (const [index, artwork] of CARRIAGE_ARTWORK_CATALOG.entries()) {
    let input;
    if (artwork.kind === 'painting') input = await download(DOWNLOADS[artwork.id]);
    if (artwork.kind === 'theme') input = themeInput(artwork.id);
    if (artwork.kind === 'calligraphy') input = calligraphyInput(artwork.title, calligraphyFontBase64);

    const original = await boundedWebp(input, path.join(originalRoot, `${artwork.id}.webp`));
    const thumbnail = await sharp(original)
        .resize({ width: 512, height: 512, fit: 'contain', background: '#efeee8' })
        .grayscale().normalize().webp({ quality: 78, effort: 6 }).toBuffer();
    await writeFile(path.join(thumbRoot, `${artwork.id}.webp`), thumbnail);
    atlasParts.push({ input: thumbnail, left: (index % 4) * 512, top: Math.floor(index / 4) * 512 });
}

await sharp({ create: { width: 2048, height: 2048, channels: 4, background: '#efeee8' } })
    .composite(atlasParts).webp({ quality: 80, effort: 6 })
    .toFile(path.join(artworkRoot, 'carriage-artwork-atlas.webp'));

const zodiacParts = [];
for (let sign = 0; sign < 12; sign += 1) {
    for (let expression = 0; expression < 3; expression += 1) {
        const index = (sign * 3) + expression;
        zodiacParts.push({
            input: await sharp(zodiacHeadSvg(sign, expression)).webp({ quality: 90 }).toBuffer(),
            left: (index % 6) * 256,
            top: Math.floor(index / 6) * 256
        });
    }
}
await sharp({ create: { width: 1536, height: 1536, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } })
    .composite(zodiacParts).webp({ quality: 88, effort: 6 })
    .toFile(path.join(passengerRoot, 'zodiac-head-atlas.webp'));

const licenses = CARRIAGE_ARTWORK_CATALOG.map((item) => (
    `- ${item.title} — ${item.creator} — ${item.rights} — ${item.sourceUrl}`
)).concat(`- Ma Shan Zheng typeface — SIL Open Font License 1.1 — ${CALLIGRAPHY_FONT_URL}`).join('\n');
await writeFile(path.join(artworkRoot, 'LICENSES.md'), `# Carriage Artwork Sources\n\n${licenses}\n`);
```

Run:

```bash
node scripts/prepareCarriageVisualAssets.mjs
```

Expected: exit 0; sixteen originals, sixteen thumbnails, both atlases, and `LICENSES.md` exist locally.

- [ ] **Step 5: Run catalog tests and verify GREEN**

```bash
node --test tests/carriageArtworkCatalog.test.js
```

Expected: 3 tests pass, 0 fail.

- [ ] **Step 6: Commit only the catalog pipeline and generated assets**

```bash
git add scripts/prepareCarriageVisualAssets.mjs src/config/carriageArtworkCatalog.js tests/carriageArtworkCatalog.test.js public/textures/train/artwork public/textures/train/passengers/zodiac-head-atlas.webp
git commit -m "feat: add local carriage visual assets"
```

---

### Task 2: Deterministic Artwork Selection and Wall Clearance

**Files:**
- Create: `src/config/carriageArtworkConfig.js`
- Create: `tests/carriageArtworkConfig.test.js`

**Interfaces:**
- Consumes: `CARRIAGE_ARTWORK_CATALOG`, `CARRIAGE_THEME_ARTWORK_BY_ROOM`, `getCarriageNumberDisplayLayout`, `isFurnishingPlacementClear`, and `reservedPlacements` from the existing furnishing config.
- Produces: `CARRIAGE_ARTWORK_DRAW_CALL_BUDGET`, `getCarriageArtworkConfig(carriageConfig, { length, lowDetail, reservedPlacements })`, and `artworkPlacementsOverlap(a, b)`.
- Returned shape: `{ items, drawCalls }`, where every item merges catalog metadata with `{ placement, role }` and `role` is `theme` or `cultural`.

- [ ] **Step 1: Write failing artwork selection tests**

Create `tests/carriageArtworkConfig.test.js`:

```js
import test from 'node:test';
import assert from 'node:assert/strict';

import { getCarriageFurnishingConfig } from '../src/config/carriageFurnishingConfig.js';
import {
    CARRIAGE_ARTWORK_DRAW_CALL_BUDGET,
    artworkPlacementsOverlap,
    getCarriageArtworkConfig
} from '../src/config/carriageArtworkConfig.js';
import { isFurnishingPlacementClear } from '../src/utils/trainCarriageGeometry.js';

const carriage = (roomId, side, segmentIndex) => ({
    id: `carriage-${segmentIndex}`,
    segmentIndex,
    destination: roomId ? { roomId, side } : null,
    doors: roomId ? [{ side, relativeZ: -18 }] : [],
    displays: []
});

const build = (config, lowDetail = false) => {
    const furnishing = getCarriageFurnishingConfig(config, { length: 32, lowDetail });
    const reservedPlacements = [
        ...furnishing.shared,
        ...furnishing.traces,
        ...(furnishing.theme ? [furnishing.theme.placement] : [])
    ];
    return {
        furnishing,
        artwork: getCarriageArtworkConfig(config, {
            length: 32,
            lowDetail,
            reservedPlacements
        })
    };
};

test('keeps one matching theme poster and bounded artwork density', () => {
    ['gallery', 'studio', 'about', 'contact'].forEach((roomId, index) => {
        const full = build(carriage(roomId, index % 2 ? 'right' : 'left', index)).artwork;
        const low = build(carriage(roomId, index % 2 ? 'right' : 'left', index), true).artwork;
        assert.ok(full.items.length >= 3 && full.items.length <= 5);
        assert.ok(low.items.length >= 2 && low.items.length <= 3);
        assert.equal(full.items.filter(({ role }) => role === 'theme').length, 1);
        assert.equal(full.items.find(({ role }) => role === 'theme').id, `theme-${roomId}`);
    });
});

test('gives later route carriages cultural artwork without an invented theme', () => {
    const result = build(carriage(null, null, 8)).artwork;
    assert.ok(result.items.length >= 3 && result.items.length <= 5);
    assert.equal(result.items.some(({ role }) => role === 'theme'), false);
});

test('is deterministic while adjacent carriages receive different sequences', () => {
    const first = build(carriage('gallery', 'left', 0)).artwork.items.map(({ id }) => id);
    const remount = build(carriage('gallery', 'left', 0)).artwork.items.map(({ id }) => id);
    const adjacent = build(carriage('studio', 'right', 1)).artwork.items.map(({ id }) => id);
    assert.deepEqual(remount, first);
    assert.notDeepEqual(adjacent, first);
});

test('keeps wall art clear of train geometry and existing furnishings', () => {
    ['gallery', 'studio', 'about', 'contact'].forEach((roomId, index) => {
        const config = carriage(roomId, index % 2 ? 'right' : 'left', index);
        const { furnishing, artwork } = build(config);
        const reserved = [
            ...furnishing.shared,
            ...furnishing.traces,
            furnishing.theme.placement
        ];
        artwork.items.forEach(({ placement }) => {
            assert.equal(isFurnishingPlacementClear(placement, {
                length: 32,
                door: config.doors[0],
                displayRanges: [{ side: 'right', centerZ: 4.5, halfZ: 0.95 }]
            }), true, placement.id);
            assert.equal(reserved.some((item) => artworkPlacementsOverlap(placement, item)), false);
        });
    });
});

test('keeps artwork inside the approved three-call batch budget', () => {
    assert.deepEqual(CARRIAGE_ARTWORK_DRAW_CALL_BUDGET, { full: 3, low: 3 });
    assert.equal(build(carriage('gallery', 'left', 0)).artwork.drawCalls, 3);
});
```

- [ ] **Step 2: Run the focused test and verify RED**

```bash
node --test tests/carriageArtworkConfig.test.js
```

Expected: FAIL with `ERR_MODULE_NOT_FOUND` for `carriageArtworkConfig.js`.

- [ ] **Step 3: Implement deterministic selection and validated anchors**

Create `src/config/carriageArtworkConfig.js`:

```js
import {
    CARRIAGE_ARTWORK_CATALOG,
    CARRIAGE_THEME_ARTWORK_BY_ROOM,
    getCarriageArtworkById
} from './carriageArtworkCatalog.js';
import {
    getCarriageNumberDisplayLayout,
    isFurnishingPlacementClear
} from '../utils/trainCarriageGeometry.js';

export const CARRIAGE_ARTWORK_DRAW_CALL_BUDGET = Object.freeze({ full: 3, low: 3 });

const anchor = (id, side, z) => Object.freeze({
    id,
    kind: 'wall-artwork',
    category: 'wall',
    surface: 'wall',
    side,
    position: Object.freeze([side === 'left' ? -3.39 : 3.39, 0.25, z]),
    bounds: Object.freeze([0.06, 0.52, 0.66]),
    rotation: Object.freeze([0, 0, 0]),
    scale: Object.freeze([0.08, 1, 1.24])
});

const ANCHORS = Object.freeze([
    anchor('art-left-forward-end', 'left', 12.1),
    anchor('art-right-forward-end', 'right', 12.1),
    anchor('art-left-forward-pillar', 'left', 5.1),
    anchor('art-right-forward-pillar', 'right', 5.1),
    anchor('art-left-center', 'left', 0),
    anchor('art-right-center', 'right', 0),
    anchor('art-left-rear-pillar', 'left', -5.1),
    anchor('art-right-rear-pillar', 'right', -5.1),
    anchor('art-left-rear-end', 'left', -12.1),
    anchor('art-right-rear-end', 'right', -12.1)
]);

export const artworkPlacementsOverlap = (a, b) => {
    if (a.side !== b.side || a.surface !== 'wall' || b.surface !== 'wall') return false;
    return Math.abs(a.position[1] - b.position[1]) < (a.bounds[1] + b.bounds[1])
        && Math.abs(a.position[2] - b.position[2]) < (a.bounds[2] + b.bounds[2]);
};

const culturalArt = CARRIAGE_ARTWORK_CATALOG.filter(({ kind }) => kind !== 'theme');
const rotate = (items, amount) => items.map((_, index) => items[(index + amount) % items.length]);

export const getCarriageArtworkConfig = (carriageConfig, {
    length = 32,
    lowDetail = false,
    reservedPlacements = []
} = {}) => {
    const segmentIndex = Math.abs(carriageConfig.segmentIndex ?? 0);
    const targetCount = lowDetail ? 2 + (segmentIndex % 2) : 3 + (segmentIndex % 3);
    const display = getCarriageNumberDisplayLayout(length, 3.5, 0.14);
    const context = {
        length,
        door: carriageConfig.doors?.[0] ?? null,
        displayRanges: [{ side: 'right', centerZ: display.position[2], halfZ: display.width / 2 }]
    };
    const availableAnchors = rotate(ANCHORS, segmentIndex * 2).filter((candidate) => (
        isFurnishingPlacementClear(candidate, context)
        && !reservedPlacements.some((item) => artworkPlacementsOverlap(candidate, item))
    ));
    const themeId = CARRIAGE_THEME_ARTWORK_BY_ROOM[carriageConfig.destination?.roomId];
    const selected = [];
    if (themeId) selected.push({ artwork: getCarriageArtworkById(themeId), role: 'theme' });

    for (const artwork of rotate(culturalArt, segmentIndex * 3)) {
        if (selected.length >= targetCount) break;
        if (!selected.some(({ artwork: current }) => current.id === artwork.id)) {
            selected.push({ artwork, role: 'cultural' });
        }
    }

    const items = selected.slice(0, availableAnchors.length).map(({ artwork, role }, index) => Object.freeze({
        ...artwork,
        role,
        placement: availableAnchors[index]
    }));

    return Object.freeze({
        items: Object.freeze(items),
        drawCalls: CARRIAGE_ARTWORK_DRAW_CALL_BUDGET.full
    });
};
```

- [ ] **Step 4: Run the focused artwork tests and verify GREEN**

```bash
node --test tests/carriageArtworkCatalog.test.js tests/carriageArtworkConfig.test.js tests/carriageFurnishingLayout.test.js
```

Expected: all tests pass. If a candidate anchor fails because the current source geometry differs from the approved baseline, adjust only that anchor coordinate and keep all density and clearance assertions unchanged.

- [ ] **Step 5: Commit the artwork configuration**

```bash
git add src/config/carriageArtworkConfig.js tests/carriageArtworkConfig.test.js
git commit -m "feat: configure carriage wall artwork"
```

---

### Task 3: Deterministic Zodiac Passenger Configuration and Shared Seat Geometry

**Files:**
- Create: `src/config/carriagePassengerConfig.js`
- Modify: `src/utils/trainCarriageGeometry.js`
- Modify: `src/components/canvas/train/TrainCarriage.jsx`
- Create: `tests/carriagePassengerConfig.test.js`

**Interfaces:**
- Produces from geometry: `getCarriageSeatingBayPositions({ length, door })` and `getCarriageSeatAnchors({ length, door })`.
- Produces from config: `ZODIAC_FAMILIES`, `CARRIAGE_PASSENGER_DRAW_CALL_BUDGET`, `getCarriagePassengerConfig(carriageConfig, { length, lowDetail, reservedPlacements, standingClearancePlacements })`, and `passengerPlacementOverlaps(a, b)`.
- Passenger shape: `{ id, zodiac, zodiacIndex, age, presentation, build, outfit, pose, prop, themeLinked, animated, anchor, headAtlasRect }`.
- Returned shape: `{ characters, staticCharacters, animatedCharacters, drawCalls }`.

- [ ] **Step 1: Write failing passenger configuration tests**

Create `tests/carriagePassengerConfig.test.js`:

```js
import test from 'node:test';
import assert from 'node:assert/strict';

import { getCarriageFurnishingConfig } from '../src/config/carriageFurnishingConfig.js';
import {
    CARRIAGE_PASSENGER_DRAW_CALL_BUDGET,
    ZODIAC_FAMILIES,
    getCarriagePassengerConfig,
    passengerPlacementOverlaps
} from '../src/config/carriagePassengerConfig.js';
import {
    getCarriageSeatAnchors,
    getCarriageSeatingBayPositions
} from '../src/utils/trainCarriageGeometry.js';

const carriage = (roomId, side, segmentIndex) => ({
    id: `carriage-${segmentIndex}`,
    segmentIndex,
    destination: roomId ? { roomId, side } : null,
    doors: roomId ? [{ side, relativeZ: -18 }] : []
});

const build = (config, lowDetail = false) => {
    const furnishing = getCarriageFurnishingConfig(config, { length: 32, lowDetail });
    return getCarriagePassengerConfig(config, {
        length: 32,
        lowDetail,
        reservedPlacements: furnishing.traces,
        standingClearancePlacements: [
            ...furnishing.shared,
            ...furnishing.traces,
            ...(furnishing.theme ? [furnishing.theme.placement] : [])
        ]
    });
};

test('shares the exact current seat bays and creates three anchors per bench', () => {
    const door = { side: 'left', relativeZ: -18 };
    assert.deepEqual(getCarriageSeatingBayPositions({ length: 32, door }), [9, -9]);
    assert.equal(getCarriageSeatAnchors({ length: 32, door }).length, 12);
    assert.deepEqual(getCarriageSeatingBayPositions({ length: 32, door: null }), [9, 0, -9]);
});

test('uses all zodiac signs as repeatable families, not fixed people', () => {
    assert.equal(ZODIAC_FAMILIES.length, 12);
    const people = Array.from({ length: 18 }, (_, index) => (
        build(carriage(index % 4 === 0 ? 'gallery' : null, 'left', index)).characters
    )).flat();
    assert.deepEqual(new Set(people.map(({ zodiac }) => zodiac)), new Set(ZODIAC_FAMILIES));
    const repeated = people.find((person, index) => people.some((candidate, otherIndex) => (
        otherIndex !== index
        && candidate.zodiac === person.zodiac
        && `${candidate.age}/${candidate.outfit}/${candidate.pose}` !== `${person.age}/${person.outfit}/${person.pose}`
    )));
    assert.ok(repeated);
});

test('keeps FULL and LOW density, animation, and draw calls within budget', () => {
    const config = carriage('gallery', 'left', 0);
    const full = build(config, false);
    const low = build(config, true);
    assert.ok(full.characters.length >= 8 && full.characters.length <= 12);
    assert.ok(low.characters.length >= 4 && low.characters.length <= 6);
    assert.ok(full.animatedCharacters.length <= 1);
    assert.equal(low.animatedCharacters.length, 0);
    assert.deepEqual(CARRIAGE_PASSENGER_DRAW_CALL_BUDGET, { full: 6, low: 2 });
    assert.equal(full.drawCalls, 6);
    assert.equal(low.drawCalls, 2);
});

test('is deterministic and prevents exact adjacent duplicates', () => {
    const config = carriage('studio', 'right', 1);
    const first = build(config).characters;
    const remount = build(config).characters;
    assert.deepEqual(remount, first);
    first.slice(1).forEach((person, index) => {
        const previous = first[index];
        assert.notEqual(
            `${person.zodiac}/${person.age}/${person.outfit}/${person.pose}`,
            `${previous.zodiac}/${previous.age}/${previous.outfit}/${previous.pose}`
        );
    });
});

test('uses the exact medium theme association formula', () => {
    ['gallery', 'studio', 'about', 'contact'].forEach((roomId, index) => {
        const full = build(carriage(roomId, index % 2 ? 'right' : 'left', index));
        const low = build(carriage(roomId, index % 2 ? 'right' : 'left', index), true);
        assert.equal(
            full.characters.filter(({ themeLinked }) => themeLinked).length,
            Math.min(4, Math.max(2, Math.round(full.characters.length * 0.3)))
        );
        assert.equal(
            low.characters.filter(({ themeLinked }) => themeLinked).length,
            Math.min(2, Math.max(1, Math.round(low.characters.length * 0.3)))
        );
    });
    assert.equal(build(carriage(null, null, 9)).characters.some(({ themeLinked }) => themeLinked), false);
});

test('pairs every child with an adult in the same seating bay', () => {
    for (let index = 0; index < 12; index += 1) {
        const people = build(carriage(index % 4 === 0 ? 'about' : null, 'left', index)).characters;
        people.filter(({ age }) => age === 'child').forEach((child) => {
            assert.ok(people.some((adult) => (
                adult.anchor.bayId === child.anchor.bayId
                && Math.abs(adult.anchor.seatIndex - child.anchor.seatIndex) === 1
                && adult.age === 'adult'
                && adult.pose === 'caring-companion'
            )));
        });
    }
});

test('builds deterministic adjacent conversation tableaux', () => {
    for (let index = 1; index < 12; index += 2) {
        const people = build(carriage(null, null, index)).characters;
        const speakers = people.filter(({ pose }) => pose === 'conversation');
        assert.equal(speakers.length, 2);
        assert.equal(speakers[0].anchor.bayId, speakers[1].anchor.bayId);
        assert.equal(Math.abs(speakers[0].anchor.seatIndex - speakers[1].anchor.seatIndex), 1);
    }
});

test('keeps passengers out of occupied trace seats', () => {
    const config = carriage('gallery', 'left', 0);
    const furnishing = getCarriageFurnishingConfig(config, { length: 32, lowDetail: false });
    const result = build(config);
    result.characters.forEach(({ anchor }) => {
        assert.equal(furnishing.traces.some((trace) => passengerPlacementOverlaps(anchor, trace)), false);
    });
});

test('uses no more than two deterministic FULL standing service anchors and none in LOW', () => {
    let standingSeen = false;
    for (let index = 0; index < 12; index += 1) {
        const config = carriage(index % 4 === 0 ? 'gallery' : null, 'left', index);
        const full = build(config);
        const low = build(config, true);
        const standing = full.characters.filter(({ anchor }) => anchor.posture === 'standing');
        standingSeen ||= standing.length > 0;
        assert.ok(standing.length <= 2);
        assert.equal(low.characters.some(({ anchor }) => anchor.posture === 'standing'), false);
    }
    assert.equal(standingSeen, true);
});
```

- [ ] **Step 2: Run the focused test and verify RED**

```bash
node --test tests/carriagePassengerConfig.test.js
```

Expected: FAIL because the passenger config and shared seat helpers do not exist.

- [ ] **Step 3: Extract the current seat geometry without changing output**

Append to `src/utils/trainCarriageGeometry.js`:

```js
export const getCarriageSeatingBayPositions = ({ length, door = null }) => (
    Array.from(
        { length: Math.floor(length / 9) },
        (_, index) => (length / 2) - 7 - (index * 9)
    ).filter((localZ) => (
        !door || Math.abs(localZ - getCarriageDoorLocalZ(door, length)) > 3.8
    ))
);

export const getCarriageSeatAnchors = ({ length, door = null }) => Object.freeze(
    getCarriageSeatingBayPositions({ length, door }).flatMap((bayZ, bayIndex) => (
        [-1, 1].flatMap((sideDirection) => (
            [-1.25, 0, 1.25].map((seatOffset, seatIndex) => Object.freeze({
                id: `seat-${bayIndex}-${sideDirection < 0 ? 'left' : 'right'}-${seatIndex}`,
                bayId: `bay-${bayIndex}-${sideDirection < 0 ? 'left' : 'right'}`,
                seatIndex,
                side: sideDirection < 0 ? 'left' : 'right',
                category: 'seat',
                surface: 'seat',
                position: Object.freeze([sideDirection * 2.82, -1.12, bayZ + seatOffset]),
                bounds: Object.freeze([0.44, 0.92, 0.46]),
                rotation: Object.freeze([0, 0, 0]),
                scale: Object.freeze([1, 1, 1])
            }))
        ))
    ))
);
```

In `TrainCarriage.jsx`, import `getCarriageSeatingBayPositions` and replace the local `Array.from(...).filter(...)` block with:

```js
const seatingBays = getCarriageSeatingBayPositions({
    length,
    door: config.doors?.[0] ?? null
});
```

- [ ] **Step 4: Add the deterministic character generator**

Create `src/config/carriagePassengerConfig.js`:

```js
import {
    getCarriageNumberDisplayLayout,
    getCarriageSeatAnchors,
    isFurnishingPlacementClear
} from '../utils/trainCarriageGeometry.js';

export const ZODIAC_FAMILIES = Object.freeze([
    'rat', 'ox', 'tiger', 'rabbit', 'dragon', 'snake',
    'horse', 'goat', 'monkey', 'rooster', 'dog', 'pig'
]);

export const CARRIAGE_PASSENGER_DRAW_CALL_BUDGET = Object.freeze({ full: 6, low: 2 });

const AGE_GROUPS = Object.freeze(['young-adult', 'adult', 'elder']);
const PRESENTATIONS = Object.freeze(['feminine', 'masculine', 'neutral']);
const BUILDS = Object.freeze(['small', 'medium', 'broad']);
const GENERIC_OUTFITS = Object.freeze(['casual', 'business', 'student', 'traveller', 'workwear', 'layered-coat']);
const POSES = Object.freeze(['reading', 'sleeping', 'window-gaze', 'conversation', 'holding-luggage', 'notebook', 'resting']);
const THEME_OUTFITS = Object.freeze({
    gallery: Object.freeze(['artist-jacket', 'camera-vest', 'print-reviewer']),
    studio: Object.freeze(['engineer-jacket', 'tool-bag', 'systems-notebook']),
    about: Object.freeze(['travel-coat', 'tagged-luggage', 'journal-reader']),
    contact: Object.freeze(['mail-satchel', 'radio-operator', 'dispatch-coat'])
});

const mulberry32 = (seed) => () => {
    let value = seed += 0x6D2B79F5;
    value = Math.imul(value ^ (value >>> 15), value | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
};

const rotate = (items, amount) => items.map((_, index) => items[(index + amount) % items.length]);
const clamp = (value, minimum, maximum) => Math.min(maximum, Math.max(minimum, value));

export const passengerPlacementOverlaps = (a, b) => (
    Math.abs(a.position[0] - b.position[0]) < (a.bounds[0] + b.bounds[0])
    && Math.abs(a.position[2] - b.position[2]) < (a.bounds[2] + b.bounds[2])
);

const shuffled = (items, random) => {
    const result = [...items];
    for (let index = result.length - 1; index > 0; index -= 1) {
        const target = Math.floor(random() * (index + 1));
        [result[index], result[target]] = [result[target], result[index]];
    }
    return result;
};

const headAtlasRect = (zodiacIndex, expressionIndex) => {
    const index = (zodiacIndex * 3) + expressionIndex;
    return Object.freeze([
        (index % 6) / 6,
        1 - ((Math.floor(index / 6) + 1) / 6),
        1 / 6,
        1 / 6
    ]);
};

const getStandingAnchors = ({ length, door, reservedPlacements }) => {
    const display = getCarriageNumberDisplayLayout(length, 3.5, 0.14);
    const context = {
        length,
        door,
        displayRanges: [{
            side: 'right',
            centerZ: display.position[2],
            halfZ: display.width / 2
        }]
    };
    return [
        { id: 'standing-left-forward', side: 'left', position: [-2.88, -1.65, 4.2] },
        { id: 'standing-right-forward', side: 'right', position: [2.88, -1.65, 4.2] },
        { id: 'standing-left-rear', side: 'left', position: [-2.88, -1.65, -4.2] },
        { id: 'standing-right-rear', side: 'right', position: [2.88, -1.65, -4.2] }
    ].map((item) => Object.freeze({
        ...item,
        bayId: null,
        seatIndex: null,
        posture: 'standing',
        category: 'floor',
        surface: 'floor',
        bounds: Object.freeze([0.58, 1.55, 0.52]),
        rotation: Object.freeze([0, 0, 0]),
        scale: Object.freeze([1, 1, 1]),
        position: Object.freeze(item.position)
    })).filter((anchor) => (
        isFurnishingPlacementClear(anchor, context)
        && !reservedPlacements.some((item) => passengerPlacementOverlaps(anchor, item))
    ));
};

export const getCarriagePassengerConfig = (carriageConfig, {
    length = 32,
    lowDetail = false,
    reservedPlacements = [],
    standingClearancePlacements = []
} = {}) => {
    const segmentIndex = Math.abs(carriageConfig.segmentIndex ?? 0);
    const random = mulberry32((segmentIndex + 1) * 0x9E3779B1);
    const door = carriageConfig.doors?.[0] ?? null;
    let anchors = shuffled(getCarriageSeatAnchors({
        length,
        door
    }).filter((seat) => !reservedPlacements.some((item) => passengerPlacementOverlaps(seat, item))), random);
    const requestedCount = lowDetail ? 4 + (segmentIndex % 3) : 8 + (segmentIndex % 5);
    const passengerCount = Math.min(requestedCount, anchors.length);
    const needsAdjacentScene = !lowDetail && (
        segmentIndex % 2 === 1
        || (passengerCount >= 10 && segmentIndex % 3 === 0)
    );
    if (needsAdjacentScene && passengerCount >= 2) {
        let pair = null;
        for (let first = 0; first < anchors.length && !pair; first += 1) {
            const second = anchors.findIndex((anchor, index) => (
                index > first
                && anchor.bayId === anchors[first].bayId
                && Math.abs(anchor.seatIndex - anchors[first].seatIndex) === 1
            ));
            if (second > first) pair = [first, second];
        }
        if (pair) {
            anchors = [
                anchors[pair[0]],
                anchors[pair[1]],
                ...anchors.filter((_, index) => index !== pair[0] && index !== pair[1])
            ];
        }
    }
    const standingAnchors = lowDetail || segmentIndex % 4 !== 1
        ? []
        : shuffled(getStandingAnchors({
            length,
            door,
            reservedPlacements: standingClearancePlacements
        }), random).slice(0, Math.min(2, passengerCount));
    standingAnchors.forEach((anchor, index) => {
        anchors[passengerCount - 1 - index] = anchor;
    });
    const roomId = carriageConfig.destination?.roomId ?? null;
    const themeCount = roomId
        ? clamp(Math.round(passengerCount * 0.3), lowDetail ? 1 : 2, lowDetail ? 2 : 4)
        : 0;
    const zodiacOrder = rotate(ZODIAC_FAMILIES, segmentIndex * 5);
    const characters = [];

    for (let index = 0; index < passengerCount; index += 1) {
        const zodiacIndex = ZODIAC_FAMILIES.indexOf(zodiacOrder[index % zodiacOrder.length]);
        const themeLinked = index < themeCount;
        const themeOutfits = THEME_OUTFITS[roomId] ?? GENERIC_OUTFITS;
        characters.push({
            id: `passenger-${segmentIndex}-${index}`,
            zodiac: ZODIAC_FAMILIES[zodiacIndex],
            zodiacIndex,
            age: AGE_GROUPS[(index + segmentIndex) % AGE_GROUPS.length],
            presentation: PRESENTATIONS[(index + (segmentIndex * 2)) % PRESENTATIONS.length],
            build: BUILDS[(index + segmentIndex) % BUILDS.length],
            outfit: themeLinked
                ? themeOutfits[index % themeOutfits.length]
                : GENERIC_OUTFITS[(index + segmentIndex) % GENERIC_OUTFITS.length],
            pose: anchors[index].posture === 'standing'
                ? 'waiting'
                : POSES[(index + (segmentIndex * 3)) % POSES.length],
            prop: ['book', 'bag', 'bottle', 'ticket', null][(index + segmentIndex) % 5],
            themeLinked,
            animated: !lowDetail && index === passengerCount - 1,
            anchor: anchors[index],
            headAtlasRect: headAtlasRect(zodiacIndex, (index + segmentIndex) % 3)
        });
    }

    if (!lowDetail && segmentIndex % 2 === 1) {
        if (
            characters[0].anchor.bayId === characters[1].anchor.bayId
            && Math.abs(characters[0].anchor.seatIndex - characters[1].anchor.seatIndex) === 1
        ) {
            characters[0] = { ...characters[0], pose: 'conversation', animated: false };
            characters[1] = { ...characters[1], pose: 'conversation', animated: false };
        }
    }

    if (!lowDetail && characters.length >= 10 && segmentIndex % 3 === 0) {
        const companionIndex = characters.findIndex((person, index) => (
            index > 0
            && person.anchor.bayId === characters[0].anchor.bayId
            && Math.abs(person.anchor.seatIndex - characters[0].anchor.seatIndex) === 1
        ));
        if (companionIndex > 0 && companionIndex !== 1) {
            const secondAnchor = characters[1].anchor;
            characters[1] = { ...characters[1], anchor: characters[companionIndex].anchor };
            characters[companionIndex] = { ...characters[companionIndex], anchor: secondAnchor };
        }
        const adult = { ...characters[0], age: 'adult', pose: 'caring-companion', animated: false };
        const child = {
            ...characters[1],
            age: 'child',
            pose: 'travelling-companion',
            animated: false
        };
        if (
            child.anchor.bayId === adult.anchor.bayId
            && Math.abs(child.anchor.seatIndex - adult.anchor.seatIndex) === 1
        ) {
            characters[0] = adult;
            characters[1] = child;
        }
    }

    const frozen = Object.freeze(characters.map((person) => Object.freeze(person)));
    return Object.freeze({
        characters: frozen,
        staticCharacters: Object.freeze(frozen.filter(({ animated }) => !animated)),
        animatedCharacters: Object.freeze(frozen.filter(({ animated }) => animated)),
        drawCalls: lowDetail
            ? CARRIAGE_PASSENGER_DRAW_CALL_BUDGET.low
            : CARRIAGE_PASSENGER_DRAW_CALL_BUDGET.full
    });
};
```

- [ ] **Step 5: Run passenger, geometry, and carriage tests**

```bash
node --test tests/carriagePassengerConfig.test.js tests/carriageFurnishingLayout.test.js tests/trainCarriage.test.js
```

Expected: all tests pass and the existing seating-bay render positions remain unchanged.

- [ ] **Step 6: Commit the shared seat and passenger configuration**

```bash
git add src/config/carriagePassengerConfig.js src/utils/trainCarriageGeometry.js src/components/canvas/train/TrainCarriage.jsx tests/carriagePassengerConfig.test.js
git commit -m "feat: configure zodiac carriage passengers"
```

---

### Task 4: Shared Atlas Materials and Resource Lifecycle

**Files:**
- Create: `src/components/canvas/train/carriageAtlasMaterial.js`
- Create: `src/components/canvas/train/AtlasInstanceBatch.jsx`
- Modify: `src/components/canvas/train/carriageFurnishingResources.js`
- Modify: `tests/carriageFurnishingResources.test.js`

**Interfaces:**
- Produces: `createCarriageAtlasMaterial(texture)`, extended `createCarriageFurnishingResources()`, and `AtlasInstanceBatch`.
- Extended resources contain `geometries.plane`, `textures.artworkAtlas`, `textures.zodiacHeads`, `materials.artworkAtlas`, and `materials.zodiacHeads`.
- `AtlasInstanceBatch` consumes items with `position`, `rotation`, `scale`, and `atlasRect`; `interactive=false` disables raycasts, while `interactive=true` calls `onSelect(item, event)`.

- [ ] **Step 1: Extend failing resource tests**

Add to `tests/carriageFurnishingResources.test.js`:

```js
test('creates shared atlas textures, plane geometry, and shader materials', () => {
    const resources = createCarriageFurnishingResources();
    assert.equal(resources.geometries.plane instanceof THREE.PlaneGeometry, true);
    assert.equal(resources.textures.artworkAtlas instanceof THREE.Texture, true);
    assert.equal(resources.textures.zodiacHeads instanceof THREE.Texture, true);
    assert.equal(resources.materials.artworkAtlas instanceof THREE.ShaderMaterial, true);
    assert.equal(resources.materials.zodiacHeads instanceof THREE.ShaderMaterial, true);
    assert.equal(resources.materials.artworkAtlas.uniforms.atlas.value, resources.textures.artworkAtlas);
    disposeCarriageFurnishingResources(resources);
});

test('disposes extended geometry, textures, and materials once', () => {
    const resources = createCarriageFurnishingResources();
    const owned = [
        ...Object.values(resources.geometries),
        ...Object.values(resources.textures),
        ...Object.values(resources.materials)
    ];
    const calls = new Map(owned.map((resource) => [resource, 0]));
    owned.forEach((resource) => {
        resource.dispose = () => calls.set(resource, calls.get(resource) + 1);
    });
    disposeCarriageFurnishingResources(resources);
    owned.forEach((resource) => assert.equal(calls.get(resource), 1));
});
```

- [ ] **Step 2: Run the resource test and verify RED**

```bash
node --test tests/carriageFurnishingResources.test.js
```

Expected: FAIL because the extended atlas resources do not exist.

- [ ] **Step 3: Add the shared atlas shader factory**

Create `src/components/canvas/train/carriageAtlasMaterial.js`:

```js
import * as THREE from 'three';

export const createCarriageAtlasMaterial = (texture) => new THREE.ShaderMaterial({
    uniforms: { atlas: { value: texture } },
    vertexShader: `
        attribute vec4 instanceAtlasRect;
        varying vec2 vAtlasUv;
        void main() {
            vAtlasUv = instanceAtlasRect.xy + (uv * instanceAtlasRect.zw);
            gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0);
        }
    `,
    fragmentShader: `
        uniform sampler2D atlas;
        varying vec2 vAtlasUv;
        void main() {
            vec4 sampled = texture2D(atlas, vAtlasUv);
            if (sampled.a < 0.08) discard;
            gl_FragColor = sampled;
        }
    `,
    transparent: true,
    side: THREE.DoubleSide,
    depthWrite: true
});
```

- [ ] **Step 4: Extend manager-owned furnishing resources**

Update `carriageFurnishingResources.js` so the complete factory and disposer are:

```js
import * as THREE from 'three';
import { TRAIN_LINE_COLORS } from './trainLineStyle.js';
import {
    CARRIAGE_ARTWORK_ATLAS_PATH,
    ZODIAC_HEAD_ATLAS_PATH
} from '../../../config/carriageArtworkCatalog.js';
import { createCarriageAtlasMaterial } from './carriageAtlasMaterial.js';

const loadManagedTexture = (url) => {
    const texture = typeof Image === 'undefined'
        ? new THREE.Texture()
        : new THREE.TextureLoader().load(url);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.minFilter = THREE.LinearMipmapLinearFilter;
    texture.magFilter = THREE.LinearFilter;
    return texture;
};

export const createCarriageFurnishingResources = () => {
    const textures = {
        artworkAtlas: loadManagedTexture(CARRIAGE_ARTWORK_ATLAS_PATH),
        zodiacHeads: loadManagedTexture(ZODIAC_HEAD_ATLAS_PATH)
    };
    return {
        geometries: {
            box: new THREE.BoxGeometry(1, 1, 1),
            cylinder: new THREE.CylinderGeometry(0.5, 0.5, 1, 8),
            torus: new THREE.TorusGeometry(0.5, 0.09, 5, 12),
            plane: new THREE.PlaneGeometry(1, 1)
        },
        textures,
        materials: {
            paper: new THREE.MeshBasicMaterial({ color: TRAIN_LINE_COLORS.paper }),
            paperDark: new THREE.MeshBasicMaterial({ color: TRAIN_LINE_COLORS.paperDark }),
            outline: new THREE.MeshBasicMaterial({ color: TRAIN_LINE_COLORS.ink, wireframe: true }),
            artworkAtlas: createCarriageAtlasMaterial(textures.artworkAtlas),
            zodiacHeads: createCarriageAtlasMaterial(textures.zodiacHeads)
        }
    };
};

export const disposeCarriageFurnishingResources = (resources) => {
    Object.values(resources.geometries).forEach((geometry) => geometry.dispose());
    Object.values(resources.textures).forEach((texture) => texture.dispose());
    Object.values(resources.materials).forEach((material) => material.dispose());
};
```

- [ ] **Step 5: Add the reusable instanced atlas batch**

Create `src/components/canvas/train/AtlasInstanceBatch.jsx`:

```jsx
import { useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { DISABLED_RAYCAST } from './FurnishingInstanceBatch.jsx';

const AtlasInstanceBatch = ({
    items,
    geometry,
    material,
    interactive = false,
    onSelect,
    onPointerOver,
    onPointerOut
}) => {
    const meshRef = useRef();
    const instanceGeometry = useMemo(() => {
        const next = geometry.clone();
        next.setAttribute('instanceAtlasRect', new THREE.InstancedBufferAttribute(
            new Float32Array(items.flatMap(({ atlasRect }) => atlasRect)),
            4
        ));
        return next;
    }, [geometry, items]);
    const matrices = useMemo(() => items.map((item) => new THREE.Matrix4().compose(
        new THREE.Vector3(...item.position),
        new THREE.Quaternion().setFromEuler(new THREE.Euler(...item.rotation)),
        new THREE.Vector3(...item.scale)
    )), [items]);

    useEffect(() => () => instanceGeometry.dispose(), [instanceGeometry]);
    useLayoutEffect(() => {
        matrices.forEach((matrix, index) => meshRef.current?.setMatrixAt(index, matrix));
        if (meshRef.current) meshRef.current.instanceMatrix.needsUpdate = true;
    }, [matrices]);

    if (items.length === 0) return null;
    return (
        <instancedMesh
            ref={meshRef}
            args={[instanceGeometry, material, items.length]}
            raycast={interactive ? undefined : DISABLED_RAYCAST}
            onClick={interactive ? (event) => onSelect?.(items[event.instanceId], event) : undefined}
            onPointerOver={interactive ? onPointerOver : undefined}
            onPointerOut={interactive ? onPointerOut : undefined}
        />
    );
};

export default AtlasInstanceBatch;
```

Export `DISABLED_RAYCAST` from `FurnishingInstanceBatch.jsx` exactly as it is currently declared.

- [ ] **Step 6: Run lifecycle and existing component tests**

```bash
node --test tests/carriageFurnishingResources.test.js tests/carriageFurnishingComponents.test.js tests/trainCarriage.test.js
```

Expected: all tests pass.

- [ ] **Step 7: Commit the atlas resource layer**

```bash
git add src/components/canvas/train/carriageAtlasMaterial.js src/components/canvas/train/AtlasInstanceBatch.jsx src/components/canvas/train/carriageFurnishingResources.js src/components/canvas/train/FurnishingInstanceBatch.jsx tests/carriageFurnishingResources.test.js
git commit -m "feat: add shared carriage atlas resources"
```

---

### Task 5: Batched Passenger Rendering and Shared Ambient Motion

**Files:**
- Create: `src/components/canvas/train/passengerGeometry.js`
- Create: `src/components/canvas/train/CarriagePassengerLayer.jsx`
- Modify: `src/components/canvas/train/SharedCarriageFixtures.jsx`
- Modify: `src/components/canvas/train/CarriageFurnishingLayer.jsx`
- Create: `tests/carriagePassengerComponents.test.js`
- Modify: `tests/carriageFurnishingComponents.test.js`

**Interfaces:**
- Produces: `buildPassengerBodyParts(character, { local })`, including the thin 3D head backing, `buildPassengerHead(character, { local })`, and `CarriagePassengerLayer`.
- `CarriagePassengerLayer` consumes `{ passengerConfig, resources, lowDetail, animatedPassengerRef }`.
- `SharedCarriageFixtures` consumes parent-owned `leftStrapRef` and `rightStrapRef` and owns no frame callback.
- `CarriageFurnishingLayer` owns the only furnishing `useFrame` callback and updates both strap refs and the single optional animated passenger ref.

- [ ] **Step 1: Write failing component-structure tests**

Create `tests/carriagePassengerComponents.test.js`:

```js
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const read = (path) => readFile(path, 'utf8').catch(() => '');
const passengerSource = await read('src/components/canvas/train/CarriagePassengerLayer.jsx');
const geometrySource = await read('src/components/canvas/train/passengerGeometry.js');
const fixtureSource = await read('src/components/canvas/train/SharedCarriageFixtures.jsx');
const layerSource = await read('src/components/canvas/train/CarriageFurnishingLayer.jsx');

test('renders static bodies and heads through non-raycast batches', () => {
    assert.match(passengerSource, /FurnishingInstanceBatch/);
    assert.match(passengerSource, /AtlasInstanceBatch/);
    assert.match(passengerSource, /staticCharacters/);
    assert.doesNotMatch(passengerSource, /onClick|onPointerOver|onPointerEnter/);
    assert.match(geometrySource, /buildPassengerBodyParts/);
    assert.match(geometrySource, /buildPassengerHead/);
    assert.match(geometrySource, /head-backing/);
    assert.match(geometrySource, /character\.presentation/);
    assert.match(geometrySource, /bottle|ticket/);
});

test('keeps one optional animated root and none in LOW', () => {
    assert.match(passengerSource, /animatedCharacters/);
    assert.match(passengerSource, /animatedPassengerRef/);
    assert.match(passengerSource, /lowDetail/);
    assert.doesNotMatch(passengerSource, /useFrame\(/);
});

test('owns exactly one furnishing frame callback above straps and passengers', () => {
    assert.equal((layerSource.match(/useFrame\(/g) ?? []).length, 1);
    assert.equal((fixtureSource.match(/useFrame\(/g) ?? []).length, 0);
    assert.match(layerSource, /leftStrapRef/);
    assert.match(layerSource, /rightStrapRef/);
    assert.match(layerSource, /animatedPassengerRef/);
});

test('does not allocate Three objects or arrays in the shared frame callback', () => {
    const body = layerSource.slice(layerSource.indexOf('useFrame('));
    assert.doesNotMatch(body, /new THREE\.|new Array|Array\.from|\[\.\.\./);
});
```

Update the existing frame-loop assertion in `tests/carriageFurnishingComponents.test.js` to expect the one callback in `CarriageFurnishingLayer.jsx` and zero in `SharedCarriageFixtures.jsx`.

- [ ] **Step 2: Run focused tests and verify RED**

```bash
node --test tests/carriagePassengerComponents.test.js tests/carriageFurnishingComponents.test.js
```

Expected: FAIL because the passenger render files do not exist and the callback still lives in `SharedCarriageFixtures`.

- [ ] **Step 3: Expand characters into shared box primitives and atlas heads**

Create `src/components/canvas/train/passengerGeometry.js`:

```js
const part = (id, position, scale, rotation = [0, 0, 0]) => ({
    id, position, scale, rotation
});

const buildScale = Object.freeze({ small: 0.88, medium: 1, broad: 1.12 });

export const buildPassengerBodyParts = (character, { local = false } = {}) => {
    const [anchorX, anchorY, anchorZ] = character.anchor.position;
    const baseX = local ? 0 : anchorX;
    const baseY = local ? 0 : anchorY;
    const baseZ = local ? 0 : anchorZ;
    const inward = character.anchor.side === 'left' ? 1 : -1;
    const width = buildScale[character.build] ?? 1;
    const reading = character.pose === 'reading' || character.pose === 'notebook';
    const sleeping = character.pose === 'sleeping';
    const standing = character.anchor.posture === 'standing';
    const armY = standing ? baseY + 1.14 : reading ? baseY + 0.5 : baseY + 0.35;
    const armX = baseX + (inward * (reading ? 0.36 : 0.12));
    const headSize = character.age === 'child' ? 0.62 : 0.76;
    const headY = baseY + (standing ? 2 : 1.22);
    const prefix = character.id;
    const items = [
        part(`${prefix}-torso`, [baseX, baseY + (standing ? 1.34 : 0.58), baseZ], [0.5 * width, 0.72, 0.42]),
        part(`${prefix}-hips`, [baseX, baseY + (standing ? 0.88 : 0.15), baseZ], [0.52 * width, 0.18, 0.4]),
        part(`${prefix}-head-backing`, [baseX + (inward * 0.01), headY, baseZ], [0.07, headSize, headSize]),
        part(`${prefix}-arm-a`, [armX, armY, baseZ - 0.25], [0.42, 0.13, 0.13], [0, 0, reading ? -0.25 * inward : 0.15 * inward]),
        part(`${prefix}-arm-b`, [armX, armY, baseZ + 0.25], [0.42, 0.13, 0.13], [0, 0, reading ? -0.25 * inward : -0.1 * inward]),
        ...(standing ? [
            part(`${prefix}-thigh-a`, [baseX, baseY + 0.58, baseZ - 0.2], [0.17, 0.58, 0.17]),
            part(`${prefix}-thigh-b`, [baseX, baseY + 0.58, baseZ + 0.2], [0.17, 0.58, 0.17]),
            part(`${prefix}-shin-a`, [baseX, baseY + 0.12, baseZ - 0.2], [0.16, 0.52, 0.16]),
            part(`${prefix}-shin-b`, [baseX, baseY + 0.12, baseZ + 0.2], [0.16, 0.52, 0.16])
        ] : [
            part(`${prefix}-thigh-a`, [baseX + (inward * 0.3), baseY + 0.02, baseZ - 0.2], [0.58, 0.16, 0.16]),
            part(`${prefix}-thigh-b`, [baseX + (inward * 0.3), baseY + 0.02, baseZ + 0.2], [0.58, 0.16, 0.16]),
            part(`${prefix}-shin-a`, [baseX + (inward * 0.58), baseY - 0.28, baseZ - 0.2], [0.16, 0.52, 0.16]),
            part(`${prefix}-shin-b`, [baseX + (inward * 0.58), baseY - 0.28, baseZ + 0.2], [0.16, 0.52, 0.16])
        ])
    ];
    if (character.outfit.includes('coat') || character.outfit.includes('jacket')) {
        items.push(part(`${prefix}-coat`, [baseX - (inward * 0.04), baseY + (standing ? 1.22 : 0.42), baseZ], [0.55 * width, 0.5, 0.46]));
    }
    const collarWidth = character.presentation === 'feminine'
        ? 0.34
        : character.presentation === 'masculine' ? 0.24 : 0.29;
    items.push(part(
        `${prefix}-${character.presentation}-collar`,
        [baseX + (inward * 0.28), baseY + (standing ? 1.55 : 0.78), baseZ],
        [0.08, 0.16, collarWidth]
    ));
    if (character.prop === 'book' || reading) {
        items.push(part(`${prefix}-book`, [baseX + (inward * 0.62), baseY + (standing ? 1.08 : 0.42), baseZ], [0.08, 0.34, 0.46], [0, 0, 0.2 * inward]));
    }
    if (character.prop === 'bag') {
        items.push(part(`${prefix}-bag`, [baseX + (inward * 0.28), baseY + (standing ? 0.3 : -0.28), baseZ + 0.42], [0.48, 0.46, 0.32]));
    }
    if (character.prop === 'bottle') {
        items.push(part(`${prefix}-bottle`, [baseX + (inward * 0.42), baseY + (standing ? 0.86 : 0.3), baseZ + 0.34], [0.12, 0.32, 0.12]));
    }
    if (character.prop === 'ticket') {
        items.push(part(`${prefix}-ticket`, [baseX + (inward * 0.5), baseY + (standing ? 1.05 : 0.42), baseZ], [0.04, 0.18, 0.28]));
    }
    if (sleeping) items[0].rotation = [0, 0, 0.08 * inward];
    return items;
};

export const buildPassengerHead = (character, { local = false } = {}) => {
    const [anchorX, anchorY, anchorZ] = character.anchor.position;
    const inward = character.anchor.side === 'left' ? 1 : -1;
    const standing = character.anchor.posture === 'standing';
    return {
        id: `${character.id}-head`,
        position: [local ? inward * 0.04 : anchorX + (inward * 0.04), (local ? 0 : anchorY) + (standing ? 2 : 1.22), local ? 0 : anchorZ],
        rotation: [0, inward > 0 ? Math.PI / 2 : -Math.PI / 2, character.pose === 'sleeping' ? 0.12 * inward : 0],
        scale: [character.age === 'child' ? 0.68 : 0.82, character.age === 'child' ? 0.68 : 0.82, 1],
        atlasRect: character.headAtlasRect
    };
};
```

- [ ] **Step 4: Render static batches and one animated character root**

Create `src/components/canvas/train/CarriagePassengerLayer.jsx`:

```jsx
import { useMemo } from 'react';
import FurnishingInstanceBatch from './FurnishingInstanceBatch.jsx';
import AtlasInstanceBatch from './AtlasInstanceBatch.jsx';
import { buildPassengerBodyParts, buildPassengerHead } from './passengerGeometry.js';

const CarriagePassengerLayer = ({
    passengerConfig,
    resources,
    lowDetail,
    animatedPassengerRef
}) => {
    const staticBodies = useMemo(() => passengerConfig.staticCharacters.flatMap((character) => (
        buildPassengerBodyParts(character)
    )), [passengerConfig.staticCharacters]);
    const staticHeads = useMemo(() => passengerConfig.staticCharacters.map((character) => (
        buildPassengerHead(character)
    )), [passengerConfig.staticCharacters]);

    return (
        <group name="carriage-zodiac-passengers">
            <FurnishingInstanceBatch
                items={staticBodies}
                geometry={resources.geometries.box}
                material={lowDetail ? resources.materials.outline : resources.materials.paper}
                outlineMaterial={lowDetail ? undefined : resources.materials.outline}
            />
            <AtlasInstanceBatch
                items={staticHeads}
                geometry={resources.geometries.plane}
                material={resources.materials.zodiacHeads}
            />
            {!lowDetail && passengerConfig.animatedCharacters.map((character) => (
                <group
                    key={character.id}
                    ref={animatedPassengerRef}
                    position={character.anchor.position}
                >
                    <FurnishingInstanceBatch
                        items={buildPassengerBodyParts(character, { local: true })}
                        geometry={resources.geometries.box}
                        material={resources.materials.paper}
                        outlineMaterial={resources.materials.outline}
                    />
                    <AtlasInstanceBatch
                        items={[buildPassengerHead(character, { local: true })]}
                        geometry={resources.geometries.plane}
                        material={resources.materials.zodiacHeads}
                    />
                </group>
            ))}
        </group>
    );
};

export default CarriagePassengerLayer;
```

- [ ] **Step 5: Move strap and passenger motion into the parent layer**

In `SharedCarriageFixtures.jsx`, remove the `useFrame` import, local strap refs, and callback. Accept `leftStrapRef` and `rightStrapRef` as props and pass them to the existing two `StrapRow` components.

Update `CarriageFurnishingLayer.jsx` to the following complete passenger-enabled composition; artwork is added in Task 6:

```jsx
import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { getCarriageFurnishingConfig } from '../../../config/carriageFurnishingConfig.js';
import { getCarriagePassengerConfig } from '../../../config/carriagePassengerConfig.js';
import SharedCarriageFixtures from './SharedCarriageFixtures.jsx';
import PassengerTraces from './PassengerTraces.jsx';
import CarriageThemeZone from './CarriageThemeZone.jsx';
import CarriagePassengerLayer from './CarriagePassengerLayer.jsx';

const CarriageFurnishingLayer = ({ config, length, resources, lowDetail }) => {
    const leftStrapRef = useRef();
    const rightStrapRef = useRef();
    const animatedPassengerRef = useRef();
    const furnishing = useMemo(() => getCarriageFurnishingConfig(config, {
        length,
        lowDetail
    }), [config, length, lowDetail]);
    const reservedPlacements = useMemo(() => [
        ...furnishing.shared,
        ...furnishing.traces,
        ...(furnishing.theme ? [furnishing.theme.placement] : [])
    ], [furnishing]);
    const passengers = useMemo(() => getCarriagePassengerConfig(config, {
        length,
        lowDetail,
        reservedPlacements: furnishing.traces,
        standingClearancePlacements: reservedPlacements
    }), [config, furnishing.traces, length, lowDetail, reservedPlacements]);

    useFrame(({ clock }, delta) => {
        if (lowDetail) return;
        const blend = Math.min(1, delta * 8);
        const time = clock.getElapsedTime();
        if (leftStrapRef.current) {
            leftStrapRef.current.rotation.x += ((Math.sin(time * 0.72) * 0.012) - leftStrapRef.current.rotation.x) * blend;
        }
        if (rightStrapRef.current) {
            rightStrapRef.current.rotation.x += ((Math.sin((time * 0.72) + 1.4) * 0.012) - rightStrapRef.current.rotation.x) * blend;
        }
        if (animatedPassengerRef.current) {
            animatedPassengerRef.current.rotation.z = Math.sin((time * 0.6) + 0.8) * 0.008;
            animatedPassengerRef.current.scale.y = 1 + (Math.sin(time * 0.9) * 0.006);
        }
    });

    if (!resources) return null;
    return (
        <group name="carriage-furnishing-layer">
            <SharedCarriageFixtures
                placements={furnishing.shared}
                resources={resources}
                lowDetail={lowDetail}
                leftStrapRef={leftStrapRef}
                rightStrapRef={rightStrapRef}
            />
            <PassengerTraces placements={furnishing.traces} resources={resources} />
            <CarriageThemeZone theme={furnishing.theme} resources={resources} lowDetail={lowDetail} />
            <CarriagePassengerLayer
                passengerConfig={passengers}
                resources={resources}
                lowDetail={lowDetail}
                animatedPassengerRef={animatedPassengerRef}
            />
        </group>
    );
};

export default CarriageFurnishingLayer;
```

- [ ] **Step 6: Run passenger and furnishing tests and verify GREEN**

```bash
node --test tests/carriagePassengerConfig.test.js tests/carriagePassengerComponents.test.js tests/carriageFurnishingComponents.test.js tests/trainCarriage.test.js
```

Expected: all tests pass; source checks find one furnishing frame callback and no passenger pointer handlers.

- [ ] **Step 7: Run focused lint and commit passenger rendering**

```bash
npx eslint src/config/carriagePassengerConfig.js src/utils/trainCarriageGeometry.js src/components/canvas/train/passengerGeometry.js src/components/canvas/train/CarriagePassengerLayer.jsx src/components/canvas/train/SharedCarriageFixtures.jsx src/components/canvas/train/CarriageFurnishingLayer.jsx tests/carriagePassengerConfig.test.js tests/carriagePassengerComponents.test.js tests/carriageFurnishingComponents.test.js
git add src/components/canvas/train/passengerGeometry.js src/components/canvas/train/CarriagePassengerLayer.jsx src/components/canvas/train/SharedCarriageFixtures.jsx src/components/canvas/train/CarriageFurnishingLayer.jsx tests/carriagePassengerComponents.test.js tests/carriageFurnishingComponents.test.js
git commit -m "feat: render zodiac carriage passengers"
```

---

### Task 6: Clickable Batched Wall Artwork

**Files:**
- Create: `src/components/canvas/train/CarriageWallArtLayer.jsx`
- Modify: `src/components/canvas/train/CarriageFurnishingLayer.jsx`
- Create: `tests/carriageArtworkInteraction.test.js`
- Modify: `tests/carriageFurnishingComponents.test.js`

**Interfaces:**
- `CarriageWallArtLayer` consumes `{ artworkConfig, resources, segmentIndex }`.
- The frame boxes remain non-raycast. The single atlas image batch is interactive and opens `{ layout: 'carriage-artwork', artwork }` through `SceneContext.openOverlay`.
- Viewer artwork payload: `{ id, originalPath, thumbnailPath, accessibleName }`.

- [ ] **Step 1: Write failing wall-art rendering and budget tests**

Create `tests/carriageArtworkInteraction.test.js` with the first three tests; Task 7 appends viewer tests to the same file:

```js
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

import { CARRIAGE_ARTWORK_DRAW_CALL_BUDGET } from '../src/config/carriageArtworkConfig.js';
import { CARRIAGE_PASSENGER_DRAW_CALL_BUDGET } from '../src/config/carriagePassengerConfig.js';

const read = (path) => readFile(path, 'utf8').catch(() => '');
const artSource = await read('src/components/canvas/train/CarriageWallArtLayer.jsx');
const layerSource = await read('src/components/canvas/train/CarriageFurnishingLayer.jsx');
const atlasSource = await read('src/components/canvas/train/AtlasInstanceBatch.jsx');

test('keeps only the atlas image batch interactive', () => {
    assert.match(artSource, /FurnishingInstanceBatch/);
    assert.match(artSource, /AtlasInstanceBatch/);
    assert.match(artSource, /interactive/);
    assert.match(artSource, /event\.stopPropagation\(\)/);
    assert.match(artSource, /layout:\s*'carriage-artwork'/);
    assert.match(atlasSource, /items\[event\.instanceId\]/);
    assert.doesNotMatch(artSource, /useFrame\(/);
});

test('composes deterministic artwork inside the furnishing layer', () => {
    assert.match(layerSource, /getCarriageArtworkConfig/);
    assert.match(layerSource, /<CarriageWallArtLayer/);
    assert.match(layerSource, /reservedPlacements/);
});

test('keeps combined passenger and artwork draw calls within new-feature budgets', () => {
    assert.ok(CARRIAGE_ARTWORK_DRAW_CALL_BUDGET.full + CARRIAGE_PASSENGER_DRAW_CALL_BUDGET.full <= 10);
    assert.ok(CARRIAGE_ARTWORK_DRAW_CALL_BUDGET.low + CARRIAGE_PASSENGER_DRAW_CALL_BUDGET.low <= 5);
});
```

Add to `tests/carriageFurnishingComponents.test.js`:

```js
test('adds passengers and one clickable wall-art layer without pointer handlers on the parent', () => {
    assert.match(layerSource, /<CarriagePassengerLayer/);
    assert.match(layerSource, /<CarriageWallArtLayer/);
    assert.doesNotMatch(layerSource, /onClick|onPointerOver|onPointerEnter/);
});
```

- [ ] **Step 2: Run interaction tests and verify RED**

```bash
node --test tests/carriageArtworkInteraction.test.js tests/carriageFurnishingComponents.test.js
```

Expected: FAIL because `CarriageWallArtLayer` is absent from the composition.

- [ ] **Step 3: Implement the clickable batched wall layer**

Create `src/components/canvas/train/CarriageWallArtLayer.jsx`:

```jsx
import { useEffect, useMemo } from 'react';
import { useScene } from '../../../context/SceneContext.jsx';
import FurnishingInstanceBatch from './FurnishingInstanceBatch.jsx';
import AtlasInstanceBatch from './AtlasInstanceBatch.jsx';

const fitArtwork = (aspectRatio) => {
    const width = Math.min(1.24, aspectRatio);
    return { width, height: width / aspectRatio };
};

const CarriageWallArtLayer = ({ artworkConfig, resources, segmentIndex }) => {
    const { openOverlay } = useScene();
    const frames = useMemo(() => artworkConfig.items.map((item) => {
        const { width, height } = fitArtwork(item.aspectRatio);
        return {
            id: `${item.placement.id}-frame`,
            position: item.placement.position,
            rotation: [0, 0, 0],
            scale: [0.1, height + 0.12, width + 0.12]
        };
    }), [artworkConfig.items]);
    const images = useMemo(() => artworkConfig.items.map((item) => {
        const { width, height } = fitArtwork(item.aspectRatio);
        const inward = item.placement.side === 'left' ? 0.065 : -0.065;
        return {
            ...item,
            position: [
                item.placement.position[0] + inward,
                item.placement.position[1],
                item.placement.position[2]
            ],
            rotation: [0, item.placement.side === 'left' ? Math.PI / 2 : -Math.PI / 2, 0],
            scale: [width, height, 1]
        };
    }), [artworkConfig.items]);

    useEffect(() => () => {
        document.body.style.cursor = '';
    }, []);

    const selectArtwork = (item, event) => {
        event.stopPropagation();
        openOverlay({
            layout: 'carriage-artwork',
            artwork: {
                id: item.id,
                originalPath: item.originalPath,
                thumbnailPath: item.thumbnailPath,
                accessibleName: item.title
            }
        });
    };

    return (
        <group name={`carriage-wall-art-${segmentIndex}`}>
            <FurnishingInstanceBatch
                items={frames}
                geometry={resources.geometries.box}
                material={resources.materials.paperDark}
                outlineMaterial={resources.materials.outline}
            />
            <AtlasInstanceBatch
                items={images}
                geometry={resources.geometries.plane}
                material={resources.materials.artworkAtlas}
                interactive
                onSelect={selectArtwork}
                onPointerOver={(event) => {
                    event.stopPropagation();
                    document.body.style.cursor = 'pointer';
                }}
                onPointerOut={() => {
                    document.body.style.cursor = '';
                }}
            />
        </group>
    );
};

export default CarriageWallArtLayer;
```

- [ ] **Step 4: Add artwork configuration and rendering to the parent composition**

In `CarriageFurnishingLayer.jsx`, add:

```js
import { getCarriageArtworkConfig } from '../../../config/carriageArtworkConfig.js';
import CarriageWallArtLayer from './CarriageWallArtLayer.jsx';
```

Reuse the `reservedPlacements` memo introduced in Task 5 for standing-passenger clearance. After the passenger config, add only the artwork memo:

```js
const artwork = useMemo(() => getCarriageArtworkConfig(config, {
    length,
    lowDetail,
    reservedPlacements
}), [config, length, lowDetail, reservedPlacements]);
```

Mount this immediately after `CarriageThemeZone` and before passengers:

```jsx
<CarriageWallArtLayer
    artworkConfig={artwork}
    resources={resources}
    segmentIndex={config.segmentIndex}
/>
```

- [ ] **Step 5: Run artwork, passenger, furnishing, and door tests**

```bash
node --test tests/carriageArtworkCatalog.test.js tests/carriageArtworkConfig.test.js tests/carriageArtworkInteraction.test.js tests/carriagePassengerConfig.test.js tests/carriagePassengerComponents.test.js tests/carriageFurnishingComponents.test.js tests/trainCarriage.test.js tests/trainConnectionDoors.test.js
```

Expected: all focused tests pass; only the artwork image batch has an enabled raycast.

- [ ] **Step 6: Run focused lint and commit the wall layer**

```bash
npx eslint src/config/carriageArtworkConfig.js src/components/canvas/train/AtlasInstanceBatch.jsx src/components/canvas/train/CarriageWallArtLayer.jsx src/components/canvas/train/CarriageFurnishingLayer.jsx tests/carriageArtworkConfig.test.js tests/carriageArtworkInteraction.test.js tests/carriageFurnishingComponents.test.js
git add src/components/canvas/train/CarriageWallArtLayer.jsx src/components/canvas/train/CarriageFurnishingLayer.jsx tests/carriageArtworkInteraction.test.js tests/carriageFurnishingComponents.test.js
git commit -m "feat: add clickable carriage wall art"
```

---

### Task 7: Image-Only Viewer, Accessible Controls, and Train Input Gate

**Files:**
- Create: `src/components/ui/CarriageArtworkViewer.jsx`
- Create: `src/styles/CarriageArtworkViewer.scss`
- Modify: `src/components/ui/GlobalOverlay.jsx`
- Modify: `src/context/SceneContext.jsx`
- Modify: `src/components/ui/TrainRouteScreenReaderOverlay.jsx`
- Modify: `src/components/canvas/train/CarriageWallArtLayer.jsx`
- Modify: `src/components/canvas/Experience.jsx`
- Modify: `tests/carriageArtworkInteraction.test.js`
- Modify: `tests/trainJourney.test.js`

**Interfaces:**
- Reuses: `SceneContext.openOverlay(content)` and `closeOverlay()`.
- Adds non-modal registry APIs: `registerTrainArtworkItems(segmentIndex, items)`, `unregisterTrainArtworkItems(segmentIndex)`, and flattened `trainArtworkItems`.
- Viewer content remains `{ layout: 'carriage-artwork', artwork: { id, originalPath, thumbnailPath, accessibleName } }`.
- `Experience` derives `isCarriageArtworkOpen` from existing `overlayContent`; no new camera or route state is created.

- [ ] **Step 1: Append failing viewer, accessibility, and input-gate tests**

Append to `tests/carriageArtworkInteraction.test.js`:

```js
const viewerSource = await read('src/components/ui/CarriageArtworkViewer.jsx');
const globalOverlaySource = await read('src/components/ui/GlobalOverlay.jsx');
const sceneContextSource = await read('src/context/SceneContext.jsx');
const screenReaderSource = await read('src/components/ui/TrainRouteScreenReaderOverlay.jsx');
const experienceSource = await read('src/components/canvas/Experience.jsx');

test('renders an image-only accessible dialog with three close paths', () => {
    assert.match(viewerSource, /role="dialog"/);
    assert.match(viewerSource, /aria-modal="true"/);
    assert.match(viewerSource, /event\.key === 'Escape'/);
    assert.match(viewerSource, /event\.target === event\.currentTarget/);
    assert.match(viewerSource, /artwork\.originalPath/);
    assert.match(viewerSource, /artwork\.thumbnailPath/);
    assert.doesNotMatch(viewerSource, /description|projectUrl|pagination/);
});

test('delegates artwork content through the existing global overlay state', () => {
    assert.match(globalOverlaySource, /CarriageArtworkViewer/);
    assert.match(globalOverlaySource, /layout === 'carriage-artwork'/);
    assert.doesNotMatch(sceneContextSource, /artworkModalOpen|secondOverlay/);
});

test('registers active art for screen readers and restores the same open action', () => {
    assert.match(sceneContextSource, /registerTrainArtworkItems/);
    assert.match(sceneContextSource, /unregisterTrainArtworkItems/);
    assert.match(screenReaderSource, /trainArtworkItems/);
    assert.match(screenReaderSource, /openOverlay/);
    assert.match(artSource, /registerTrainArtworkItems/);
});

test('gates existing train input without changing route or camera ownership', () => {
    assert.match(experienceSource, /isCarriageArtworkOpen/);
    assert.match(experienceSource, /overlayContent\?\.layout === 'carriage-artwork'/);
    assert.match(experienceSource, /scrollEnabled:[\s\S]{0,180}!isCarriageArtworkOpen/);
    assert.match(experienceSource, /parallaxEnabled:[\s\S]{0,180}!isCarriageArtworkOpen/);
    assert.doesNotMatch(viewerSource, /useThree|camera|TrainJourneyController/);
});
```

Add a source assertion to `tests/trainJourney.test.js` that `Experience` gates both `scrollEnabled` and `parallaxEnabled` with `!isCarriageArtworkOpen` while leaving `TrainJourneyController` props unchanged.

- [ ] **Step 2: Run viewer and journey tests and verify RED**

```bash
node --test tests/carriageArtworkInteraction.test.js tests/trainJourney.test.js
```

Expected: FAIL because the viewer, registry, screen-reader controls, and input gate do not exist.

- [ ] **Step 3: Create the image-only accessible viewer**

Create `src/components/ui/CarriageArtworkViewer.jsx`:

```jsx
import { useEffect, useRef, useState } from 'react';
import '../../styles/CarriageArtworkViewer.scss';

const CarriageArtworkViewer = ({ artwork, onClose }) => {
    const [useFallback, setUseFallback] = useState(false);
    const dialogRef = useRef();
    const closeRef = useRef();
    const previousFocusRef = useRef();

    useEffect(() => {
        setUseFallback(false);
    }, [artwork.id]);

    useEffect(() => {
        previousFocusRef.current = document.activeElement;
        closeRef.current?.focus();
        const handleKeyDown = (event) => {
            if (event.key === 'Escape') {
                event.preventDefault();
                onClose();
                return;
            }
            if (event.key !== 'Tab') return;
            const controls = dialogRef.current?.querySelectorAll('button, [href], [tabindex]:not([tabindex="-1"])');
            if (!controls?.length) return;
            const first = controls[0];
            const last = controls[controls.length - 1];
            if (event.shiftKey && document.activeElement === first) {
                event.preventDefault();
                last.focus();
            } else if (!event.shiftKey && document.activeElement === last) {
                event.preventDefault();
                first.focus();
            }
        };
        window.addEventListener('keydown', handleKeyDown);
        return () => {
            window.removeEventListener('keydown', handleKeyDown);
            previousFocusRef.current?.focus?.();
        };
    }, [onClose]);

    const handleImageError = () => {
        if (!useFallback) setUseFallback(true);
        else onClose();
    };

    return (
        <div
            className="carriage-artwork-viewer"
            onPointerDown={(event) => {
                if (event.target === event.currentTarget) onClose();
            }}
        >
            <div
                ref={dialogRef}
                className="carriage-artwork-viewer__dialog"
                role="dialog"
                aria-modal="true"
                aria-label="Artwork viewer"
            >
                <button
                    ref={closeRef}
                    type="button"
                    className="carriage-artwork-viewer__close"
                    aria-label="Close artwork viewer"
                    onClick={onClose}
                >
                    ×
                </button>
                <img
                    className="carriage-artwork-viewer__image"
                    src={useFallback ? artwork.thumbnailPath : artwork.originalPath}
                    alt={artwork.accessibleName}
                    onError={handleImageError}
                />
            </div>
        </div>
    );
};

export default CarriageArtworkViewer;
```

Create `src/styles/CarriageArtworkViewer.scss`:

```scss
.carriage-artwork-viewer {
    position: fixed;
    inset: 0;
    z-index: 2200;
    display: grid;
    place-items: center;
    padding: clamp(1rem, 4vw, 3rem);
    background: rgba(8, 8, 8, 0.82);
    backdrop-filter: blur(5px);
    pointer-events: auto;
}

.carriage-artwork-viewer__dialog {
    position: relative;
    display: grid;
    place-items: center;
    width: min(92vw, 1180px);
    height: min(88vh, 860px);
    padding: clamp(0.7rem, 2vw, 1.4rem);
    background: #111;
    border: 2px solid #eee;
    box-shadow: 0 18px 70px rgba(0, 0, 0, 0.55);
}

.carriage-artwork-viewer__image {
    display: block;
    width: 100%;
    height: 100%;
    object-fit: contain;
}

.carriage-artwork-viewer__close {
    position: absolute;
    top: 0.5rem;
    right: 0.5rem;
    z-index: 1;
    width: 2.75rem;
    height: 2.75rem;
    border: 2px solid #111;
    background: #eee;
    color: #111;
    font-size: 2rem;
    line-height: 1;
}

.carriage-artwork-viewer__close:focus-visible {
    outline: 3px solid #fff;
    outline-offset: 3px;
}

@media (max-width: 600px) {
    .carriage-artwork-viewer { padding: 0.65rem; }
    .carriage-artwork-viewer__dialog { width: 100%; height: 82vh; padding: 0.45rem; }
}
```

- [ ] **Step 4: Delegate the existing overlay layout to the new viewer**

Import `CarriageArtworkViewer` in `GlobalOverlay.jsx`. After the existing hooks and `cachedContent` update, but before rendering `ContentCard`, add:

```jsx
if (overlayContent?.layout === 'carriage-artwork') {
    return (
        <CarriageArtworkViewer
            artwork={overlayContent.artwork}
            onClose={closeOverlay}
        />
    );
}
if (!overlayContent && cachedContent?.layout === 'carriage-artwork') return null;
```

This branch must appear after all `GlobalOverlay` hooks so React hook order remains stable.

- [ ] **Step 5: Register active artwork controls through SceneContext**

In `SceneContext.jsx`, add state and callbacks beside `overlayContent`:

```js
const [trainArtworkGroups, setTrainArtworkGroups] = useState({});

const registerTrainArtworkItems = useCallback((segmentIndex, items) => {
    setTrainArtworkGroups((current) => ({ ...current, [segmentIndex]: items }));
}, []);

const unregisterTrainArtworkItems = useCallback((segmentIndex) => {
    setTrainArtworkGroups((current) => {
        const next = { ...current };
        delete next[segmentIndex];
        return next;
    });
}, []);

const trainArtworkItems = useMemo(() => Object.entries(trainArtworkGroups)
    .sort(([left], [right]) => Number(left) - Number(right))
    .flatMap(([, items]) => items), [trainArtworkGroups]);
```

Expose `trainArtworkItems`, `registerTrainArtworkItems`, and `unregisterTrainArtworkItems` in the provider value and dependency list.

In `CarriageWallArtLayer.jsx`, destructure all three existing/added actions:

```js
const {
    openOverlay,
    registerTrainArtworkItems,
    unregisterTrainArtworkItems
} = useScene();
```

Build and register controls:

```js
const accessibleItems = useMemo(() => artworkConfig.items.map((item) => ({
    id: `${segmentIndex}-${item.id}`,
    label: item.title,
    artwork: {
        id: item.id,
        originalPath: item.originalPath,
        thumbnailPath: item.thumbnailPath,
        accessibleName: item.title
    }
})), [artworkConfig.items, segmentIndex]);

useEffect(() => {
    registerTrainArtworkItems(segmentIndex, accessibleItems);
    return () => unregisterTrainArtworkItems(segmentIndex);
}, [accessibleItems, registerTrainArtworkItems, segmentIndex, unregisterTrainArtworkItems]);
```

- [ ] **Step 6: Expose matching screen-reader buttons**

Update `TrainRouteScreenReaderOverlay.jsx` to use `useScene()` and append this section inside the existing hidden route `<nav>`:

```jsx
<section aria-label="Artwork in active train carriages">
    <h2>Carriage artwork</h2>
    {trainArtworkItems.map((item) => (
        <button
            key={item.id}
            type="button"
            onClick={() => openOverlay({ layout: 'carriage-artwork', artwork: item.artwork })}
        >
            View {item.label}
        </button>
    ))}
</section>
```

- [ ] **Step 7: Gate existing train input while the viewer is open**

In `Experience.jsx`, include `overlayContent` in the existing `useScene()` destructuring and add:

```js
const isCarriageArtworkOpen = overlayContent?.layout === 'carriage-artwork';
```

Add `&& !isCarriageArtworkOpen` to both the current `scrollEnabled` and `parallaxEnabled` expressions passed to `useInfiniteCamera`. Do not change `TrainJourneyController`, route state, camera constraints, or `setCameraOverride`.

- [ ] **Step 8: Run focused interaction and journey tests**

```bash
node --test tests/carriageArtworkInteraction.test.js tests/trainJourney.test.js tests/trainConnectionDoors.test.js tests/carriageFurnishingComponents.test.js tests/trainCarriage.test.js
```

Expected: all tests pass; the viewer uses existing overlay state, screen-reader controls mirror active images, and train input is gated only while the artwork layout is open.

- [ ] **Step 9: Run focused lint and commit viewer integration**

```bash
npx eslint src/components/ui/CarriageArtworkViewer.jsx src/components/ui/GlobalOverlay.jsx src/context/SceneContext.jsx src/components/ui/TrainRouteScreenReaderOverlay.jsx src/components/canvas/train/CarriageWallArtLayer.jsx src/components/canvas/Experience.jsx tests/carriageArtworkInteraction.test.js tests/trainJourney.test.js
git add src/components/ui/CarriageArtworkViewer.jsx src/styles/CarriageArtworkViewer.scss src/components/ui/GlobalOverlay.jsx src/context/SceneContext.jsx src/components/ui/TrainRouteScreenReaderOverlay.jsx src/components/canvas/train/CarriageWallArtLayer.jsx src/components/canvas/Experience.jsx tests/carriageArtworkInteraction.test.js tests/trainJourney.test.js
git commit -m "feat: add carriage artwork viewer"
```

---

### Task 8: Full Regression, Browser Acceptance, and Evidence

**Files:**
- Modify: `tests/trainCarriage.test.js`
- Create: `docs/evidence/carriage-artwork-zodiac-passengers/README.md`
- Create after browser capture: `docs/evidence/carriage-artwork-zodiac-passengers/desktop-gallery-passengers.png`
- Create after browser capture: `docs/evidence/carriage-artwork-zodiac-passengers/desktop-gallery-theme-thumbnail.png`
- Create after browser capture: `docs/evidence/carriage-artwork-zodiac-passengers/desktop-gallery-theme-viewer.png`
- Create after browser capture: `docs/evidence/carriage-artwork-zodiac-passengers/desktop-gallery-painting-viewer.png`
- Create after browser capture: `docs/evidence/carriage-artwork-zodiac-passengers/desktop-gallery-calligraphy-viewer.png`
- Create after browser capture: `docs/evidence/carriage-artwork-zodiac-passengers/desktop-gallery-side-door.png`
- Create after browser capture: `docs/evidence/carriage-artwork-zodiac-passengers/desktop-gallery-connection-open.png`
- Create after browser capture: `docs/evidence/carriage-artwork-zodiac-passengers/desktop-studio-passengers.png`
- Create after browser capture: `docs/evidence/carriage-artwork-zodiac-passengers/desktop-about-passengers.png`
- Create after browser capture: `docs/evidence/carriage-artwork-zodiac-passengers/desktop-contact-passengers.png`
- Create after browser capture: `docs/evidence/carriage-artwork-zodiac-passengers/mobile-gallery-passengers.png`
- Create after browser capture: `docs/evidence/carriage-artwork-zodiac-passengers/mobile-gallery-artwork-viewer.png`
- Create after browser capture: `docs/evidence/carriage-artwork-zodiac-passengers/low-gallery-passengers.png`
- Create after browser capture: `docs/evidence/carriage-artwork-zodiac-passengers/low-gallery-artwork.png`

**Interfaces:**
- Consumes: the completed local assets, deterministic configs, render layers, viewer, accessibility registry, and input gate.
- Produces: fresh automated, build, browser, interaction, LOW, and console evidence; no application API.

- [ ] **Step 1: Add final static integration assertions before the last verification run**

Add these tests to `tests/trainCarriage.test.js`:

```js
const passengerLayerSource = await readFile(
    path.join(projectRoot, 'src/components/canvas/train/CarriagePassengerLayer.jsx'),
    'utf8'
);
const wallArtLayerSource = await readFile(
    path.join(projectRoot, 'src/components/canvas/train/CarriageWallArtLayer.jsx'),
    'utf8'
);

test('composes artwork and zodiac passengers inside the existing moving furnishing layer', () => {
    const rigStart = carriageSource.indexOf('<CarriageMotionRig');
    const rigEnd = carriageSource.indexOf('</CarriageMotionRig>');
    const furnishingStart = carriageSource.indexOf('<CarriageFurnishingLayer');
    assert.ok(rigStart >= 0 && furnishingStart > rigStart && furnishingStart < rigEnd);
    assert.match(furnishingLayerSource, /<CarriagePassengerLayer/);
    assert.match(furnishingLayerSource, /<CarriageWallArtLayer/);
});

test('keeps passengers decorative and limits new pointer ownership to wall art', () => {
    assert.doesNotMatch(passengerLayerSource, /onClick|onPointerOver|onPointerEnter/);
    assert.match(wallArtLayerSource, /interactive/);
    assert.match(wallArtLayerSource, /layout:\s*'carriage-artwork'/);
    assert.doesNotMatch(passengerLayerSource, /useThree|camera|addEventListener/);
    assert.doesNotMatch(wallArtLayerSource, /useThree|camera|TrainJourneyController/);
});
```

- [ ] **Step 2: Run every focused feature and train regression test**

Use a Node runtime allowed by `package.json`, then run:

```bash
node --test tests/carriageArtworkCatalog.test.js tests/carriageArtworkConfig.test.js tests/carriagePassengerConfig.test.js tests/carriageFurnishingResources.test.js tests/carriagePassengerComponents.test.js tests/carriageArtworkInteraction.test.js tests/carriageFurnishingLayout.test.js tests/carriageFurnishingConfig.test.js tests/carriageFurnishingComponents.test.js tests/trainCarriage.test.js tests/trainConnectionDoors.test.js tests/trainJourney.test.js
```

Expected: every focused test passes with 0 failures.

- [ ] **Step 3: Run focused lint, the full suite, build, and diff checks**

```bash
npx eslint scripts/prepareCarriageVisualAssets.mjs src/config/carriageArtworkCatalog.js src/config/carriageArtworkConfig.js src/config/carriagePassengerConfig.js src/utils/trainCarriageGeometry.js src/components/canvas/train/carriageAtlasMaterial.js src/components/canvas/train/carriageFurnishingResources.js src/components/canvas/train/AtlasInstanceBatch.jsx src/components/canvas/train/passengerGeometry.js src/components/canvas/train/CarriagePassengerLayer.jsx src/components/canvas/train/SharedCarriageFixtures.jsx src/components/canvas/train/CarriageWallArtLayer.jsx src/components/canvas/train/CarriageFurnishingLayer.jsx src/components/ui/CarriageArtworkViewer.jsx src/components/ui/GlobalOverlay.jsx src/context/SceneContext.jsx src/components/ui/TrainRouteScreenReaderOverlay.jsx src/components/canvas/Experience.jsx tests/carriageArtworkCatalog.test.js tests/carriageArtworkConfig.test.js tests/carriagePassengerConfig.test.js tests/carriagePassengerComponents.test.js tests/carriageArtworkInteraction.test.js
node --test
node node_modules/vite/bin/vite.js build
git diff --check
```

Expected: ESLint exits 0, the complete test suite has 0 failures, Vite exits 0, and `git diff --check` prints nothing. The existing Vite large-chunk warning is acceptable; new compile or runtime warnings are not.

- [ ] **Step 4: Start the production-like preview**

```bash
node node_modules/vite/bin/vite.js preview --host 127.0.0.1 --port 4173
```

Expected: preview serves `http://127.0.0.1:4173/`.

- [ ] **Step 5: Complete desktop FULL browser acceptance**

Using the in-app browser, board the train and capture the exact desktop files listed above. Verify before recording PASS:

- Gallery contains 8–12 visibly distinct passengers, including different zodiac families, ages, presentations, builds, outfits, poses, and props.
- Illustrated zodiac heads retain rounded silhouettes and a visible shallow 3D backing while bodies remain modular monochrome primitives.
- Any optional standing passengers occupy validated wall-side service anchors; there are no more than two, and carriages without a valid anchor fall back to seated scenes.
- Most passengers are static; the one selected animated passenger shows only subtle breathing or sway.
- Gallery, Studio, About, and Contact each show medium theme association rather than a uniform cast.
- Each destination carriage contains 3–5 wall images and exactly one matching project poster.
- Route walls show monochrome thumbnails. Opening the theme poster, one painting, and one calligraphy frame shows their local original-color or original ink-and-paper image.
- The viewer contains no visible title, description, pagination, or project link.
- Close button, backdrop click, and `Escape` each close the viewer. Train movement remains fixed while open and resumes from the same position afterward.
- Clicking a Gallery side door still enters the existing Gallery room.
- Clicking an inter-carriage door still opens the existing connection and leaves the route clear.
- Passengers and frames do not intersect the aisle, seat envelope, door zones, connection zones, windows, route board, carriage number, or camera envelope.
- Browser console warning and error logs remain empty.
- Network inspection shows no artwork request to a remote host; all artwork and atlas requests resolve from `127.0.0.1:4173`.

- [ ] **Step 6: Complete mobile and LOW browser acceptance**

Set the viewport to 390 × 844 and capture `mobile-gallery-passengers.png` and `mobile-gallery-artwork-viewer.png`. Verify touch opens and closes artwork, image containment does not crop, and the route does not move behind the viewer.

Then use a browser device profile that the existing performance detection reports as `LOW`, without adding a query-string quality override. Capture `low-gallery-passengers.png` and `low-gallery-artwork.png`. Verify 4–6 static passengers, 2–3 clickable artworks, no passenger animation, and preservation of the primary theme poster.

- [ ] **Step 7: Record only observed PASS evidence**

After every condition above passes, create `docs/evidence/carriage-artwork-zodiac-passengers/README.md`:

```markdown
# Carriage Artwork and Zodiac Passenger Acceptance Evidence

Verified against the approved design on 2026-08-05.

## Captures

- `desktop-gallery-passengers.png` — FULL Gallery passenger density and variety.
- `desktop-gallery-theme-thumbnail.png` — monochrome Gallery theme poster in the carriage.
- `desktop-gallery-theme-viewer.png` — original-color Gallery theme poster viewer.
- `desktop-gallery-painting-viewer.png` — original-color public-domain painting viewer.
- `desktop-gallery-calligraphy-viewer.png` — original ink-and-paper calligraphy viewer.
- `desktop-gallery-side-door.png` — passenger and artwork clearance at the working side door.
- `desktop-gallery-connection-open.png` — unobstructed opened connection path.
- `desktop-studio-passengers.png` — medium Studio theme association.
- `desktop-about-passengers.png` — medium About theme association.
- `desktop-contact-passengers.png` — medium Contact theme association.
- `mobile-gallery-passengers.png` — 390 × 844 passenger composition.
- `mobile-gallery-artwork-viewer.png` — 390 × 844 contained artwork viewer.
- `low-gallery-passengers.png` — LOW static 4–6 passenger fallback.
- `low-gallery-artwork.png` — LOW clickable 2–3 artwork fallback.

## Acceptance Results

- FULL passenger density and variation: PASS
- LOW passenger density and static fallback: PASS
- Medium destination-theme association: PASS
- Deterministic remount behavior: PASS
- FULL and LOW artwork density: PASS
- Exactly one matching destination poster: PASS
- Monochrome carriage thumbnails: PASS
- Local original-color viewer: PASS
- Image-only viewer with no visible metadata: PASS
- Close button, backdrop, and Escape: PASS
- Focus restoration and screen-reader artwork controls: PASS
- Train input paused and restored at the same route position: PASS
- Passenger raycasts disabled: PASS
- Shallow illustrated-head backing and optional-standing clearance: PASS
- Side-door and connection-door clicks: PASS
- Aisle, seat, door, connection, window, display, and camera clearance: PASS
- FULL and LOW draw-call budgets: PASS
- Runtime artwork requests remain local: PASS
- Desktop and mobile visual acceptance: PASS
- Browser console warnings and errors: 0
- Focused tests, full tests, ESLint, and production build: PASS
```

If any item is not observed, record it as not completed instead of writing PASS, correct the feature, rerun the relevant focused gate, and recapture the affected evidence.

- [ ] **Step 8: Commit final regression tests and evidence only**

```bash
git add tests/trainCarriage.test.js docs/evidence/carriage-artwork-zodiac-passengers/
git commit -m "docs: verify carriage artwork and zodiac passengers"
```

The implementation is complete only when the focused and full gates are freshly green, all required browser interactions were actually performed, every screenshot exists as a valid PNG, and the working tree contains no unintended staged files.
