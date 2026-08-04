import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';

import RetroStationEntryPrototype from './RetroStationEntryPrototype';
import './station-entry-retro-prototype.css';

createRoot(document.getElementById('station-entry-retro-prototype')).render(
    <StrictMode>
        <RetroStationEntryPrototype />
    </StrictMode>
);
