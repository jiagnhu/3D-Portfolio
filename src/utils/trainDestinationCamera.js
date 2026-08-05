const DEFAULT_ROOM_LOOK_OFFSET_Z = -1.2;

/**
 * The Studio tower is built directly on the side-door axis. Keeping the
 * legacy longitudinal offset here makes the camera look past that axis and
 * shifts the whole tower sideways in the viewport.
 */
export const getDestinationEntryLookZ = ({ roomId, doorWorldZ }) => (
    roomId === 'studio'
        ? doorWorldZ
        : doorWorldZ + DEFAULT_ROOM_LOOK_OFFSET_Z
);
