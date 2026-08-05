export const CARRIAGE_ARTWORK_ATLAS_PATH = '/textures/train/artwork/carriage-artwork-atlas.webp';
export const ZODIAC_PASSENGER_ATLAS_PATH = '/textures/train/passengers/zodiac-passenger-atlas-hd.webp';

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
