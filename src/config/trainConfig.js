export const TRAIN_ROUTE_ENABLED = import.meta.env?.VITE_ENABLE_TRAIN_PILOT !== 'false';
export const TRAIN_CARRIAGE_SEGMENT_LENGTH = 32;
export const LEGACY_CORRIDOR_SEGMENT_LENGTH = 80;
export const getRouteSegmentLength = (routeEnabled = TRAIN_ROUTE_ENABLED) => (
    routeEnabled
        ? TRAIN_CARRIAGE_SEGMENT_LENGTH
        : LEGACY_CORRIDOR_SEGMENT_LENGTH
);
export const TRAIN_SEGMENT_LENGTH = getRouteSegmentLength();
export const TRAIN_DOOR_CENTER_OFFSET = 2;

// Kept as an alias so the existing environment switch remains a one-line rollback.
export const TRAIN_PILOT_ENABLED = TRAIN_ROUTE_ENABLED;

export const TRAIN_DESTINATIONS = Object.freeze([
    Object.freeze({
        id: 'gallery-space',
        roomId: 'gallery',
        roomLabel: 'THE GALLERY',
        number: '01',
        label: 'GALLERY',
        spaceKind: 'existing-room',
        carriageIndex: 0,
        side: 'left',
        relativeZ: -18,
        interactionDistance: 7
    }),
    Object.freeze({
        id: 'studio-space',
        roomId: 'studio',
        roomLabel: 'THE STUDIO',
        number: '02',
        label: 'STUDIO',
        spaceKind: 'existing-room',
        carriageIndex: 1,
        side: 'right',
        relativeZ: -18,
        interactionDistance: 7
    }),
    Object.freeze({
        id: 'about-space',
        roomId: 'about',
        roomLabel: 'THE ABOUT',
        number: '03',
        label: 'ABOUT',
        spaceKind: 'existing-room',
        carriageIndex: 2,
        side: 'left',
        relativeZ: -18,
        interactionDistance: 7
    }),
    Object.freeze({
        id: 'contact-space',
        roomId: 'contact',
        roomLabel: "LET'S CONNECT",
        number: '04',
        label: 'CONTACT',
        spaceKind: 'existing-room',
        carriageIndex: 3,
        side: 'right',
        relativeZ: -18,
        interactionDistance: 7
    })
]);

// Compatibility alias for integrations that still consume the route list.
export const TRAIN_STOPS = TRAIN_DESTINATIONS;

const formatCarriageNumber = (segmentIndex) => (
    String(Math.max(0, segmentIndex) + 1).padStart(2, '0')
);

const createRouteLines = (segmentIndex, destination) => {
    const completedDestination = [...TRAIN_DESTINATIONS]
        .reverse()
        .find((candidate) => candidate.carriageIndex < segmentIndex);
    const nextDestination = destination ?? TRAIN_DESTINATIONS.find((candidate) => (
        candidate.carriageIndex >= segmentIndex
    ));
    const displayCount = Math.min(
        Math.max(segmentIndex + 1, 1),
        TRAIN_DESTINATIONS.length
    );
    const currentLabel = completedDestination?.label ?? 'ORIGIN';

    if (nextDestination) {
        return [
            `CURRENT: ${currentLabel} · ${String(displayCount).padStart(2, '0')}/${String(TRAIN_DESTINATIONS.length).padStart(2, '0')}`,
            `NEXT: ${nextDestination.label}`
        ];
    }

    return [
        `CURRENT: ${TRAIN_DESTINATIONS.at(-1).label} · COMPLETE`,
        'NEXT: END OF LINE'
    ];
};

const createCarriageDisplays = (number, segmentIndex, destination) => ([
    {
        id: `carriage-number-${number}`,
        type: 'carriage-number',
        title: `CARRIAGE ${number}`,
        lines: ['LONG-DISTANCE SERVICE']
    },
    {
        id: `route-status-${number}`,
        type: 'route-board',
        title: 'ROUTE STATUS',
        lines: createRouteLines(segmentIndex, destination)
    }
]);

export const getTrainSegmentZOffset = (segmentIndex) => (
    10 - (segmentIndex * TRAIN_SEGMENT_LENGTH)
);

export const getTrainDestinationWorldZ = (destination) => (
    getTrainSegmentZOffset(destination.carriageIndex)
    + destination.relativeZ
    + TRAIN_DOOR_CENTER_OFFSET
);

export const getTrainDestinationApproachZ = (destination) => (
    getTrainDestinationWorldZ(destination) + destination.interactionDistance
);

export const getTrainStopWorldZ = getTrainDestinationWorldZ;
export const getTrainStopApproachZ = getTrainDestinationApproachZ;

export const getTrainSideDirection = (stop) => (
    stop.side === 'left' ? -1 : 1
);

export const getTrainCarriageConfig = (
    segmentIndex,
    routeEnabled = TRAIN_ROUTE_ENABLED
) => {
    if (!routeEnabled || segmentIndex < 0) return null;

    const number = formatCarriageNumber(segmentIndex);
    const destination = TRAIN_DESTINATIONS.find((candidate) => (
        candidate.carriageIndex === segmentIndex
    )) ?? null;

    return {
        id: `carriage-${number}`,
        segmentIndex,
        number,
        type: 'passenger-carriage',
        destination,
        doors: destination
            ? [{
                id: `${destination.id}-door`,
                type: 'existing-room-door',
                destinationId: destination.id,
                roomId: destination.roomId,
                side: destination.side,
                relativeZ: destination.relativeZ,
                gapHalfLength: 1.6
            }]
            : [],
        displays: createCarriageDisplays(number, segmentIndex, destination)
    };
};
