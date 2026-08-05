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

const viewerSource = await read('src/components/ui/CarriageArtworkViewer.jsx');
const viewerStyleSource = await read('src/styles/CarriageArtworkViewer.scss');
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

test('keeps portrait and landscape artwork fully contained inside the dialog', () => {
    const dialogRule = viewerStyleSource.slice(
        viewerStyleSource.indexOf('.carriage-artwork-viewer__dialog'),
        viewerStyleSource.indexOf('.carriage-artwork-viewer__image')
    );
    const imageRule = viewerStyleSource.slice(
        viewerStyleSource.indexOf('.carriage-artwork-viewer__image'),
        viewerStyleSource.indexOf('.carriage-artwork-viewer__close')
    );

    assert.match(dialogRule, /grid-template-columns:\s*minmax\(0,\s*1fr\)/);
    assert.match(dialogRule, /grid-template-rows:\s*minmax\(0,\s*1fr\)/);
    assert.match(imageRule, /min-width:\s*0/);
    assert.match(imageRule, /min-height:\s*0/);
    assert.match(imageRule, /object-fit:\s*contain/);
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
