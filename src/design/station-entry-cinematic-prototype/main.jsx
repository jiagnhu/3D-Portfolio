import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';

import CinematicStationEntryPrototype from './CinematicStationEntryPrototype';
import './station-entry-cinematic-prototype.css';

createRoot(document.getElementById('station-entry-cinematic-prototype')).render(
    <StrictMode>
        <CinematicStationEntryPrototype />
    </StrictMode>
);
