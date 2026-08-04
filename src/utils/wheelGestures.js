export const isHorizontalWheelGesture = ({ deltaX = 0, deltaY = 0 } = {}) => {
    const horizontalDelta = Math.abs(Number(deltaX) || 0);
    const verticalDelta = Math.abs(Number(deltaY) || 0);

    return horizontalDelta > 0 && horizontalDelta > verticalDelta;
};

export const preventHorizontalHistoryNavigation = (event) => {
    if (!isHorizontalWheelGesture(event)) return false;

    if (event.cancelable !== false) event.preventDefault();
    return true;
};
