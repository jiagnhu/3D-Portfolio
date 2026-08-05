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
    'mona-lisa': 'https://collections.louvre.fr/media/cache/medium/0000000021/0000062370/0000868046_OG.JPG',
    'girl-with-pearl-earring': 'https://4x4rr42s5yd4hr7mdrjqp3euqm0hnpoe.lambda-url.us-east-1.on.aws/iiif/2/6dd738aed85597cac540ad31dd5818e86ef7f2918c7b43a9eb3123d5538e6e4c/full/1600,/0/default.jpg',
    'impression-sunrise': 'https://www.marmottan.fr/wp-content/themes/marmottan2019/collection/full/4014.jpg',
    'starry-night': 'https://www.moma.org/media/W1siZiIsIjQ2NzUxNyJdLFsicCIsImNvbnZlcnQiLCItcXVhbGl0eSA5MCAtcmVzaXplIDIwMDB4MjAwMFx1MDAzZSJdXQ.jpg?sha=314ebf8cc678676f',
    'great-wave': 'https://images.metmuseum.org/CRDImages/as/original/DP130155.jpg',
    'the-scream': 'https://ms01.nasjonalmuseet.no/iip/?iiif=/tif/NG.M.00939+GP.tif/full/1200,/0/default.jpg',
    'qingming-river': 'https://img.dpm.org.cn/Uploads/Picture/2017/05/12/s591529137db2e.jpg',
    'thousand-li': 'https://img.dpm.org.cn/Uploads/Picture/2017/04/01/s58defb9d45b7f.jpg'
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
