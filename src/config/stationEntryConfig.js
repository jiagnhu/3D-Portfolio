export const STATION_ENTRY_PHASES = Object.freeze({
    PLATFORM: 'platform',
    BOARDING: 'boarding',
    HANDOFF: 'handoff',
    COMPLETE: 'complete'
});

export const isStationEntryEnabled = (value = import.meta.env?.VITE_ENABLE_STATION_ENTRY) => (
    value !== 'false'
);

export const STATION_ENTRY_ENABLED = isStationEntryEnabled();

