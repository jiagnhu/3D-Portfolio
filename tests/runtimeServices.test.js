import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

let analytics = {};
let sanity = {};
try {
    analytics = await import('../src/config/analytics.js');
} catch {
    // RED: optional analytics configuration has not been isolated yet.
}
try {
    sanity = await import('../src/config/sanity.js');
} catch {
    // RED: Sanity configuration is still hard-coded at module load.
}

const sanityHookSource = await readFile(
    path.join(projectRoot, 'src/hooks/useSanityData.js'),
    'utf8'
);
const sanityConfigSource = await readFile(
    path.join(projectRoot, 'src/config/sanity.js'),
    'utf8'
);

test('analytics is disabled unless a real project key is configured', () => {
    assert.equal(typeof analytics.getPostHogConfig, 'function');
    assert.equal(analytics.getPostHogConfig({}), null);
    assert.deepEqual(
        analytics.getPostHogConfig({
            VITE_POSTHOG_KEY: 'phc_test',
            VITE_POSTHOG_HOST: 'https://analytics.example.test'
        }),
        {
            key: 'phc_test',
            options: {
                api_host: 'https://analytics.example.test',
                person_profiles: 'identified_only'
            }
        }
    );
});

test('Sanity is disabled without this portfolio own project configuration', () => {
    assert.equal(typeof sanity.getSanityConfig, 'function');
    assert.equal(sanity.getSanityConfig({}), null);
    assert.deepEqual(
        sanity.getSanityConfig({
            VITE_SANITY_PROJECT_ID: 'newportfolio',
            VITE_SANITY_DATASET: 'staging'
        }),
        {
            projectId: 'newportfolio',
            dataset: 'staging',
            useCdn: true,
            apiVersion: '2024-03-01'
        }
    );
    assert.doesNotMatch(sanityConfigSource, /kv5wjjmj/);
});

test('Sanity data loading has one application-owned entry point and no import-time request', () => {
    assert.doesNotMatch(sanityHookSource, /\nloadSanityData\(\);\s*$/);
});
