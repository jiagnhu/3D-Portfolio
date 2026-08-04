import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';

import LineArtStationPrototype from './LineArtStationPrototype';
import './station-entry-lineart-prototype.css';

createRoot(document.getElementById('station-entry-lineart-prototype')).render(
    <StrictMode>
        <LineArtStationPrototype />
    </StrictMode>
);

