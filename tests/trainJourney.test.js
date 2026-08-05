import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

let journeyState = {};
let destinationCamera = {};

try {
    journeyState = await import('../src/utils/trainJourneyState.js');
    destinationCamera = await import('../src/utils/trainDestinationCamera.js');
} catch {
    // The first run is expected to fail until the shared journey state exists.
}

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const experienceSource = await readFile(
    path.join(projectRoot, 'src/components/canvas/Experience.jsx'),
    'utf8'
);
const infiniteCameraSource = await readFile(
    path.join(projectRoot, 'src/hooks/useInfiniteCamera.js'),
    'utf8'
);
const navigationSource = await readFile(
    path.join(projectRoot, 'src/components/ui/NavigationUI.jsx'),
    'utf8'
);
const routeOverlaySource = await readFile(
    path.join(projectRoot, 'src/components/ui/TrainRouteScreenReaderOverlay.jsx'),
    'utf8'
);
const appSource = await readFile(path.join(projectRoot, 'src/App.jsx'), 'utf8');
const controllerSource = await readFile(
    path.join(projectRoot, 'src/components/canvas/train/TrainJourneyController.jsx'),
    'utf8'
);
const portalSource = await readFile(
    path.join(projectRoot, 'src/components/canvas/train/LiminalSideDoorPortal.jsx'),
    'utf8'
).catch(() => '');
const sceneModeSource = await readFile(
    path.join(projectRoot, 'src/utils/sceneMode.js'),
    'utf8'
).catch(() => '');
const carriageSource = await readFile(
    path.join(projectRoot, 'src/components/canvas/train/TrainCarriage.jsx'),
    'utf8'
);
const corridorSegmentSource = await readFile(
    path.join(projectRoot, 'src/components/canvas/corridor/CorridorSegment.jsx'),
    'utf8'
);

test('defines the complete reusable liminal-destination lifecycle', () => {
    assert.deepEqual(journeyState.TRAIN_JOURNEY_PHASES, {
        RIDING: 'riding',
        ARRIVING: 'arriving',
        DOOR_OPENING: 'door-opening',
        DOOR_OPEN: 'door-open',
        DISEMBARKING: 'disembarking',
        DESTINATION: 'destination',
        RETURNING: 'returning',
        DEPARTING: 'departing'
    });
});

test('maps only valid directional intents to destination transitions', () => {
    const phases = journeyState.TRAIN_JOURNEY_PHASES ?? {};

    assert.equal(journeyState.getJourneyIntent?.(phases.DOOR_OPEN, 'forward'), 'disembark');
    assert.equal(journeyState.getJourneyIntent?.(phases.DOOR_OPEN, 'backward'), null);
    assert.equal(journeyState.getJourneyIntent?.(phases.DESTINATION, 'backward'), null);
    assert.equal(journeyState.getJourneyIntent?.(phases.DESTINATION, 'forward'), null);
});

test('gives train input ownership only to the train scene mode', () => {
    assert.match(sceneModeSource, /TRAIN: 'train'/);
    assert.match(sceneModeSource, /GALLERY: 'gallery'/);
    assert.match(sceneModeSource, /STUDIO: 'studio'/);
    assert.match(sceneModeSource, /ABOUT: 'about'/);
    assert.match(sceneModeSource, /CONTACT: 'contact'/);
    assert.match(experienceSource, /const sceneMode = getSceneMode\(currentRoom\)/);
    assert.match(experienceSource, /sceneMode,\s*$/m);
    assert.match(infiniteCameraSource, /if \(!isTrainSceneMode\(sceneModeRef\.current\)\) return/);
});

test('reduces train movement during arrival and stops it in the destination space', () => {
    const phases = journeyState.TRAIN_JOURNEY_PHASES ?? {};

    assert.equal(journeyState.getTrainMovementFactor?.(phases.RIDING), 1);
    assert.equal(journeyState.getTrainMovementFactor?.(phases.ARRIVING), 0.35);
    assert.equal(journeyState.getTrainMovementFactor?.(phases.DOOR_OPEN), 0);
    assert.equal(journeyState.getTrainMovementFactor?.(phases.DEPARTING), 0.35);
});

test('keeps the existing infinite camera hook as the journey input owner', () => {
    assert.match(experienceSource, /useInfiniteCamera/);
    assert.match(experienceSource, /onNavigationIntent/);
    assert.match(experienceSource, /setCameraOverride/);
    assert.match(experienceSource, /TrainJourneyController/);
});

test('dispatches keyboard station intents before the riding-scroll guard', () => {
    const keyboardHandler = infiniteCameraSource.slice(
        infiniteCameraSource.indexOf('const handleKeyDown'),
        infiniteCameraSource.indexOf('const handleMouseMove')
    );
    const intentIndex = keyboardHandler.indexOf('dispatchNavigationIntent');
    const lockedScrollIndex = keyboardHandler.indexOf('if (!scrollEnabledRef.current) return');

    assert.ok(intentIndex >= 0);
    assert.ok(lockedScrollIndex > intentIndex);
});

test('dispatches touch station intents before applying riding movement', () => {
    const touchHandler = infiniteCameraSource.slice(
        infiniteCameraSource.indexOf('const handleTouchMove'),
        infiniteCameraSource.indexOf('const handleDeviceOrientation')
    );
    const intentIndex = touchHandler.indexOf('dispatchNavigationIntent');
    const ridingMovementIndex = touchHandler.indexOf('if (scrollEnabledRef.current)');

    assert.ok(intentIndex >= 0);
    assert.ok(ridingMovementIndex > intentIndex);
});

test('reuses existing rooms while moving their entry points to train side doors', () => {
    assert.match(navigationSource, /hasEntered && !TRAIN_ROUTE_ENABLED/);
    assert.match(appSource, /roomNavigationEnabled: !TRAIN_ROUTE_ENABLED/);
    assert.match(appSource, /<TrainRouteScreenReaderOverlay/);
    assert.match(carriageSource, /LiminalSideDoorPortal/);
    assert.match(
        experienceSource,
        /onDestinationDoorRequest=\{handleDestinationDoorRequest\}/
    );
    assert.match(experienceSource, /onEnterRoom=\{enterRoom\}/);
    assert.match(experienceSource, /onExitRoom=\{exitRoom\}/);
    assert.match(controllerSource, /onEnterRoom\?\.\(destination\.roomId\)/);
    assert.match(controllerSource, /onExitRoom\?\.\(destination\.roomId\)/);
});

test('does not mount the negative-index legacy corridor behind the active train', () => {
    assert.match(
        corridorSegmentSource,
        /TRAIN_ROUTE_ENABLED && segmentIndex < 0/
    );
});

test('tracks one active destination and mounts the existing room behind only that side door', () => {
    assert.match(experienceSource, /activeDestinationId/);
    assert.match(experienceSource, /onActiveDestinationChange/);
    assert.match(controllerSource, /onActiveDestinationChange\(destination\.id\)/);
    assert.match(carriageSource, /activeDestinationId=\{activeDestinationId\}/);
    assert.match(portalSource, /const isActive = activeDestinationId === destination\.id/);
    assert.match(portalSource, /isActive && \[/);
    assert.match(portalSource, /import RoomInterior from '\.\.\/corridor\/RoomInterior'/);
    assert.match(portalSource, /<RoomInterior/);
    assert.match(portalSource, /label=\{destination\.roomLabel\}/);
    assert.doesNotMatch(portalSource, /LiminalDestinationSpace|GenericStationPlatform/);
    assert.doesNotMatch(portalSource, /GalleryRoom|StudioRoom|AboutRoom|ContactRoom/);
});

test('routes the existing room back action through the same side door and originating carriage', () => {
    assert.match(portalSource, /currentRoom !== destination\.roomId/);
    assert.match(portalSource, /exitRequested/);
    assert.match(portalSource, /onJourneyIntent\?\.\('room-exit'\)/);
    assert.match(controllerSource, /intent === 'room-exit'/);
    assert.match(controllerSource, /activeDestinationRef\.current/);
    assert.match(controllerSource, /new THREE\.Vector3\(0, CAMERA_HEIGHT, doorWorldZ - 2\.2\)/);
    assert.match(controllerSource, /onExitRoom\?\.\(destination\.roomId\)/);
});

test('documents the existing room back control as the only room exit', () => {
    assert.match(routeOverlaySource, /Use the room back\s+control to return to the same car/);
    assert.doesNotMatch(routeOverlaySource, /scroll backward|swipe down|Page Up/i);
});

test('mirrors the proven side-door path for left and right station stops', () => {
    assert.match(controllerSource, /getTrainSideDirection/);
    assert.match(controllerSource, /sideDirection \* 2\.7/);
    assert.match(controllerSource, /sideDirection \* DESTINATION_CAMERA_X/);
    assert.match(portalSource, /getTrainSideDirection/);
    assert.match(portalSource, /sideDirection \* WALL_X/);
});

test('centers the Studio handoff on the room axis without changing other room compositions', () => {
    const getEntryLookZ = destinationCamera.getDestinationEntryLookZ;
    const disembarkSource = controllerSource.slice(
        controllerSource.indexOf('const startDisembark'),
        controllerSource.indexOf('const startReturn')
    );

    assert.equal(typeof getEntryLookZ, 'function');
    assert.equal(getEntryLookZ?.({ roomId: 'studio', doorWorldZ: -20 }), -20);
    assert.equal(getEntryLookZ?.({ roomId: 'about', doorWorldZ: -36 }), -37.2);
    assert.match(disembarkSource, /const destinationLookZ = getDestinationEntryLookZ/);
});

test('keeps each destination name visible as a side-door exit marker while riding', () => {
    assert.match(portalSource, /LIMINAL EXIT/);
    assert.match(portalSource, /\{destination\.label\}/);
    assert.match(portalSource, /side-door-destination-marker/);
});

test('lets a visible side-door click begin arrival from any riding distance', () => {
    const clickHandler = portalSource.slice(
        portalSource.indexOf('const handleDoorClick'),
        portalSource.indexOf('const handlePointerOver')
    );
    const requestHandler = controllerSource.slice(
        controllerSource.indexOf('const handleDestinationRequest'),
        controllerSource.indexOf('const handleIntent')
    );

    assert.match(controllerSource, /destinationRequestRef/);
    assert.doesNotMatch(controllerSource, /useFrame\(\(\) => \{[\s\S]*startArrival/);
    assert.match(clickHandler, /journeyPhase === TRAIN_JOURNEY_PHASES\.RIDING/);
    assert.match(clickHandler, /onDestinationDoorRequest\?\.\(destination\.id\)/);
    assert.doesNotMatch(clickHandler, /isNear/);
    assert.match(requestHandler, /startArrival\(destination\)/);
    assert.doesNotMatch(requestHandler, /interactionDistance|camera\.position/);
});

test('gates scroll and parallax for artwork viewing without changing journey controller props', () => {
    assert.match(experienceSource, /scrollEnabled:[\s\S]{0,180}!isCarriageArtworkOpen/);
    assert.match(experienceSource, /parallaxEnabled:[\s\S]{0,180}!isCarriageArtworkOpen/);
    const controllerMount = experienceSource.slice(
        experienceSource.indexOf('<TrainJourneyController'),
        experienceSource.indexOf('<InfiniteCorridorManager')
    );
    assert.doesNotMatch(controllerMount, /isCarriageArtworkOpen|overlayContent/);
});
