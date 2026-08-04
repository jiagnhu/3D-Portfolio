import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const corridorSegmentPath = path.join(
    projectRoot,
    'src/components/canvas/corridor/CorridorSegment.jsx'
);
const source = await readFile(corridorSegmentPath, 'utf8');
const packageJson = JSON.parse(
    await readFile(path.join(projectRoot, 'package.json'), 'utf8')
);
const gitignore = await readFile(path.join(projectRoot, '.gitignore'), 'utf8');
let repositoryPrd = '';
let nodeVersion = '';
let ciWorkflow = '';

try {
    repositoryPrd = await readFile(
        path.join(projectRoot, 'PRD-ITom-Post-Apocalyptic-Train-Portfolio.md'),
        'utf8'
    );
} catch {
    // RED phase: the PRD originally lived outside the project repository.
}

try {
    nodeVersion = (await readFile(path.join(projectRoot, '.nvmrc'), 'utf8')).trim();
} catch {
    // RED phase: the repository originally documented Node only in README.
}

try {
    ciWorkflow = await readFile(
        path.join(projectRoot, '.github/workflows/ci.yml'),
        'utf8'
    );
} catch {
    // RED phase: phase tests and builds originally had no CI entry point.
}

test('exposes the phase tests through the standard npm test command', () => {
    assert.equal(packageJson.scripts?.test, 'node --test');
});

test('declares the Node runtime required by Vite', () => {
    assert.equal(packageJson.engines?.node, '^20.19.0 || >=22.12.0');
});

test('ignores local Playwright session artifacts', () => {
    assert.match(gitignore, /^\.playwright-cli\/$/m);
});

test('keeps the product requirements document inside the project repository', () => {
    assert.match(repositoryPrd, /^# 末世长途列车 3D 互动作品集/m);
});

test('pins the local Node major used by development and CI', () => {
    assert.equal(nodeVersion, '24');
});

test('runs tests and production build in CI', () => {
    assert.match(ciWorkflow, /npm test/);
    assert.match(ciWorkflow, /npm run build/);
    assert.match(ciWorkflow, /node-version: 24/);
});

test('CorridorSegment selects continuous carriages through shared train configuration', () => {
    assert.match(source, /getTrainCarriageConfig/);
    assert.match(source, /<TrainCarriage/);
});

test('CorridorSegment gets its segment length from the shared train configuration', () => {
    assert.match(source, /TRAIN_SEGMENT_LENGTH/);
    assert.doesNotMatch(source, /const SEGMENT_LENGTH = 80/);
});

test('CorridorSegment keeps legacy project doors out of the train branch', () => {
    const visualBranchIndex = source.indexOf('carriageConfig ?');
    const legacyBranchIndex = source.indexOf('Legacy corridor visuals');
    const doorSectionIndex = source.indexOf('<DoorSection');

    assert.notEqual(visualBranchIndex, -1);
    assert.ok(legacyBranchIndex > visualBranchIndex);
    assert.ok(doorSectionIndex > legacyBranchIndex);
});
