import { STATION_ENTRY_PHASES } from '../../../config/stationEntryConfig';
import LineArtStationScene from './LineArtStationScene';

const StationEntry = ({ phase, progressRef, onCameraComplete, onPhaseChange }) => {
    return (
        <LineArtStationScene
            progressRef={progressRef}
            cameraActive={phase !== STATION_ENTRY_PHASES.HANDOFF}
            onJourneyComplete={onCameraComplete}
            onPhaseChange={onPhaseChange}
        />
    );
};

export default StationEntry;
