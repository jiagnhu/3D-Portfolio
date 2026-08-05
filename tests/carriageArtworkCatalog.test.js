import test from 'node:test';
import assert from 'node:assert/strict';
import { access, stat } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

import {
    CARRIAGE_ARTWORK_ATLAS_PATH,
    ZODIAC_PASSENGER_ATLAS_PATH,
    CARRIAGE_ARTWORK_CATALOG,
    CARRIAGE_THEME_ARTWORK_BY_ROOM,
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

test('builds bounded local artwork and transparent paper-passenger atlases', async () => {
    const artworkAtlas = await sharp(localPath(CARRIAGE_ARTWORK_ATLAS_PATH)).metadata();
    const passengerPath = localPath(ZODIAC_PASSENGER_ATLAS_PATH);
    const zodiacAtlas = await sharp(passengerPath).metadata();
    const passengerStats = await sharp(passengerPath).stats();
    assert.deepEqual([artworkAtlas.width, artworkAtlas.height], [2048, 2048]);
    assert.deepEqual([zodiacAtlas.width, zodiacAtlas.height], [1536, 1536]);
    assert.equal(zodiacAtlas.hasAlpha, true);
    assert.ok(Math.abs(passengerStats.channels[0].mean - passengerStats.channels[1].mean) < 0.01);
    assert.ok(Math.abs(passengerStats.channels[1].mean - passengerStats.channels[2].mean) < 0.01);
});
