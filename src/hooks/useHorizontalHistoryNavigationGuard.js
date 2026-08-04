import { useEffect } from 'react';

import { preventHorizontalHistoryNavigation } from '../utils/wheelGestures';

const useHorizontalHistoryNavigationGuard = () => {
    useEffect(() => {
        const handleHorizontalWheel = (event) => {
            preventHorizontalHistoryNavigation(event);
        };

        window.addEventListener('wheel', handleHorizontalWheel, {
            capture: true,
            passive: false
        });

        return () => {
            window.removeEventListener('wheel', handleHorizontalWheel, true);
        };
    }, []);
};

export default useHorizontalHistoryNavigationGuard;
