import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';

import StationEntryPrototype from './StationEntryPrototype';
import './station-entry-prototype.css';

createRoot(document.getElementById('station-entry-prototype')).render(
    <StrictMode>
        <StationEntryPrototype />
    </StrictMode>
);
