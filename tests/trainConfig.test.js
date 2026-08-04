import test from 'node:test';
import assert from 'node:assert/strict';

let trainConfig = {};

try {
    trainConfig = await import('../src/config/trainConfig.js');
} catch {
    // The first TDD run intentionally happens before the module exists.
}

test('uses a short carriage envelope so connections repeat at train scale', () => {
    assert.equal(trainConfig.TRAIN_CARRIAGE_SEGMENT_LENGTH, 32);
    assert.equal(trainConfig.TRAIN_SEGMENT_LENGTH, 32);
});

test('restores the original corridor envelope when the train route is disabled', () => {
    assert.equal(trainConfig.LEGACY_CORRIDOR_SEGMENT_LENGTH, 80);
    assert.equal(trainConfig.getRouteSegmentLength?.(true), 32);
    assert.equal(trainConfig.getRouteSegmentLength?.(false), 80);
});

test('shares the legacy DoorSection center offset with carriage geometry', () => {
    assert.equal(trainConfig.TRAIN_DOOR_CENTER_OFFSET, 2);
});

test('maps segment indices to the existing corridor world positions', () => {
    assert.equal(trainConfig.getTrainSegmentZOffset?.(-1), 42);
    assert.equal(trainConfig.getTrainSegmentZOffset?.(0), 10);
    assert.equal(trainConfig.getTrainSegmentZOffset?.(1), -22);
});

test('maps every forward segment to a continuous carriage', () => {
    assert.equal(trainConfig.getTrainCarriageConfig?.(-1), null);

    const first = trainConfig.getTrainCarriageConfig?.(0);
    const second = trainConfig.getTrainCarriageConfig?.(1);
    const third = trainConfig.getTrainCarriageConfig?.(2);

    assert.equal(first?.id, 'carriage-01');
    assert.equal(first?.number, '01');
    assert.equal(second?.id, 'carriage-02');
    assert.equal(second?.number, '02');
    assert.equal(third?.id, 'carriage-03');
    assert.equal(third?.number, '03');
});

test('can disable the train route without changing corridor lifecycle code', () => {
    assert.equal(trainConfig.getTrainCarriageConfig?.(0, false), null);
    assert.equal(
        trainConfig.getTrainCarriageConfig?.(0, true)?.id,
        'carriage-01'
    );
});

test('maps Gallery, Studio, About, and Contact side doors to the existing rooms', () => {
    const doors = [0, 1, 2, 3].map((segmentIndex) => {
        const carriage = trainConfig.getTrainCarriageConfig?.(segmentIndex);
        const door = carriage?.doors?.[0];

        return {
            label: carriage?.destination?.label,
            roomId: carriage?.destination?.roomId,
            destinationId: door?.destinationId,
            doorRoomId: door?.roomId,
            side: door?.side,
            relativeZ: door?.relativeZ
        };
    });

    assert.deepEqual(doors, [
        { label: 'GALLERY', roomId: 'gallery', destinationId: 'gallery-space', doorRoomId: 'gallery', side: 'left', relativeZ: -18 },
        { label: 'STUDIO', roomId: 'studio', destinationId: 'studio-space', doorRoomId: 'studio', side: 'right', relativeZ: -18 },
        { label: 'ABOUT', roomId: 'about', destinationId: 'about-space', doorRoomId: 'about', side: 'left', relativeZ: -18 },
        { label: 'CONTACT', roomId: 'contact', destinationId: 'contact-space', doorRoomId: 'contact', side: 'right', relativeZ: -18 }
    ]);
});

test('keeps side-door routing metadata separate from duplicated room content', () => {
    const expectedRoomIds = ['gallery', 'studio', 'about', 'contact'];

    [0, 1, 2, 3].forEach((segmentIndex) => {
        const stopDoor = trainConfig.getTrainCarriageConfig?.(segmentIndex)?.doors?.[0];

        assert.equal(stopDoor?.roomId, expectedRoomIds[segmentIndex]);
        assert.equal(stopDoor?.projectId, undefined);
        assert.equal(stopDoor?.stationId, undefined);
        assert.equal(stopDoor?.type, 'existing-room-door');
        assert.equal(stopDoor?.destinationId?.endsWith('-space'), true);
    });
});

test('provides carriage and route status displays without project details', () => {
    const carriage = trainConfig.getTrainCarriageConfig?.(1);

    assert.deepEqual(
        carriage?.displays?.map(({ type, title }) => ({ type, title })),
        [
            { type: 'carriage-number', title: 'CARRIAGE 02' },
            { type: 'route-board', title: 'ROUTE STATUS' }
        ]
    );
    assert.deepEqual(carriage?.displays?.[1]?.lines, [
        'CURRENT: GALLERY · 02/04',
        'NEXT: STUDIO'
    ]);
});

test('numbers the four visible project-carriage route boards from 01/04', () => {
    const visibleProgress = [0, 1, 2, 3].map((segmentIndex) => (
        trainConfig.getTrainCarriageConfig?.(segmentIndex)?.displays?.[1]?.lines?.[0]
    ));

    assert.deepEqual(visibleProgress, [
        'CURRENT: ORIGIN · 01/04',
        'CURRENT: GALLERY · 02/04',
        'CURRENT: STUDIO · 03/04',
        'CURRENT: ABOUT · 04/04'
    ]);
});

test('maps every side-door stop to the center of its short carriage', () => {
    const worldPositions = trainConfig.TRAIN_STOPS?.map((stop) => (
        trainConfig.getTrainStopWorldZ?.(stop)
    ));
    const approachPositions = trainConfig.TRAIN_STOPS?.map((stop) => (
        trainConfig.getTrainStopApproachZ?.(stop)
    ));

    assert.deepEqual(worldPositions, [-6, -38, -70, -102]);
    assert.deepEqual(approachPositions, [1, -31, -63, -95]);
});
