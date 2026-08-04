import '../../styles/ScreenReaderOverlay.scss';

const TrainRouteScreenReaderOverlay = () => (
    <div
        className="sr-overlay"
        role="complementary"
        aria-label="Accessible navigation for the train journey"
    >
        <a href="#sr-train-route" className="sr-only sr-focusable">
            Skip to train journey instructions
        </a>
        <nav id="sr-train-route" className="sr-only" aria-label="Train journey controls">
            <h1>Terminal Express — Interactive Train Journey</h1>
            <p>
                Scroll forward, swipe up, or press Page Down to move through connected carriages.
            </p>
            <p>
                Approach an inter-carriage door and activate it before moving into the next car.
            </p>
            <p>
                Activate a labelled side door to enter its existing portfolio room. Use the room back
                control to return to the same car.
            </p>
        </nav>
    </div>
);

export default TrainRouteScreenReaderOverlay;
