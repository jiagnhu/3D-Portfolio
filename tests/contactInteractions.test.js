import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { PORTFOLIO_CONTACT } from '../src/config/portfolioContent.js';

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const socialBarrelSource = await readFile(
    path.join(projectRoot, 'src/components/canvas/rooms/Contact/SocialBarrel.jsx'),
    'utf8'
);
const contactRoomSource = await readFile(
    path.join(projectRoot, 'src/components/canvas/rooms/Contact/ContactRoom.jsx'),
    'utf8'
);

test('keeps hover activation on the nearest Contact entry when hit areas overlap', () => {
    assert.match(
        socialBarrelSource,
        /const handlePointerOver = \(event\) => \{\s*event\.stopPropagation\(\);/
    );
    assert.match(
        socialBarrelSource,
        /const handlePointerOut = \(event\) => \{\s*event\.stopPropagation\(\);/
    );
});

test('opens the EMAIL entry in a browser-based composer with the recipient filled in', () => {
    assert.equal(
        PORTFOLIO_CONTACT.emailComposeUrl,
        'https://mail.google.com/mail/?view=cm&fs=1&to=tyk954903159%40gmail.com'
    );
    assert.match(contactRoomSource, /window\.open\(PORTFOLIO_CONTACT\.emailComposeUrl/);
    assert.match(contactRoomSource, /label="EMAIL"/);
    assert.doesNotMatch(contactRoomSource, /window\.location\.href\s*=\s*`mailto:/);
});
