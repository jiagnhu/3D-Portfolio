import { useEffect, useRef, useState } from 'react';
import '../../styles/CarriageArtworkViewer.scss';

const CarriageArtworkViewer = ({ artwork, onClose }) => {
    const [useFallback, setUseFallback] = useState(false);
    const dialogRef = useRef();
    const closeRef = useRef();
    const previousFocusRef = useRef();

    useEffect(() => {
        previousFocusRef.current = document.activeElement;
        closeRef.current?.focus();
        const handleKeyDown = (event) => {
            if (event.key === 'Escape') {
                event.preventDefault();
                onClose();
                return;
            }
            if (event.key !== 'Tab') return;
            const controls = dialogRef.current?.querySelectorAll('button, [href], [tabindex]:not([tabindex="-1"])');
            if (!controls?.length) return;
            const first = controls[0];
            const last = controls[controls.length - 1];
            if (event.shiftKey && document.activeElement === first) {
                event.preventDefault();
                last.focus();
            } else if (!event.shiftKey && document.activeElement === last) {
                event.preventDefault();
                first.focus();
            }
        };
        window.addEventListener('keydown', handleKeyDown);
        return () => {
            window.removeEventListener('keydown', handleKeyDown);
            previousFocusRef.current?.focus?.();
        };
    }, [onClose]);

    const handleImageError = () => {
        if (!useFallback) setUseFallback(true);
        else onClose();
    };

    return (
        <div
            className="carriage-artwork-viewer"
            onPointerDown={(event) => {
                if (event.target === event.currentTarget) onClose();
            }}
        >
            <div
                ref={dialogRef}
                className="carriage-artwork-viewer__dialog"
                role="dialog"
                aria-modal="true"
                aria-label="Artwork viewer"
            >
                <button
                    ref={closeRef}
                    type="button"
                    className="carriage-artwork-viewer__close"
                    aria-label="Close artwork viewer"
                    onClick={onClose}
                >
                    ×
                </button>
                <img
                    className="carriage-artwork-viewer__image"
                    src={useFallback ? artwork.thumbnailPath : artwork.originalPath}
                    alt={artwork.accessibleName}
                    onError={handleImageError}
                />
            </div>
        </div>
    );
};

export default CarriageArtworkViewer;
