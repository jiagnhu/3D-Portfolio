import { useCallback, useEffect, useRef } from 'react';
import { useThree } from '@react-three/fiber';
import * as THREE from 'three';
import gsap from 'gsap';

import {
    TRAIN_DESTINATIONS,
    getTrainDestinationWorldZ,
    getTrainSideDirection,
} from '../../../config/trainConfig';
import {
    TRAIN_JOURNEY_PHASES,
    getJourneyIntent
} from '../../../utils/trainJourneyState';
import {
    ORIGINAL_GALLERY_CAMERA,
    applyOriginalGalleryProjection,
    getTrainGalleryEntryPose
} from '../../../utils/galleryCameraEntry';
import { getDestinationEntryLookZ } from '../../../utils/trainDestinationCamera';

const CAMERA_HEIGHT = 0.2;
const DESTINATION_CAMERA_X = 8.1;

const TrainJourneyController = ({
    active,
    phase,
    onPhaseChange,
    onActiveDestinationChange,
    setCameraOverride,
    intentHandlerRef,
    destinationRequestRef,
    onEnterRoom,
    onExitRoom
}) => {
    const { camera } = useThree();
    const timelineRef = useRef();
    const phaseRef = useRef(phase);
    const activeDestinationRef = useRef(null);
    const phaseTimerRef = useRef();
    const roomCommitTimerRef = useRef();

    useEffect(() => {
        phaseRef.current = phase;
    }, [phase]);

    const setPhase = useCallback((nextPhase) => {
        phaseRef.current = nextPhase;
        onPhaseChange(nextPhase);
    }, [onPhaseChange]);

    const playCameraCurve = useCallback(({
        positions,
        lookTargets,
        duration,
        ease = 'power2.inOut',
        onComplete
    }) => {
        timelineRef.current?.kill();

        const positionCurve = new THREE.CatmullRomCurve3(
            positions,
            false,
            'catmullrom',
            0.38
        );
        const lookCurve = new THREE.CatmullRomCurve3(
            lookTargets,
            false,
            'catmullrom',
            0.38
        );
        const proxy = { progress: 0 };
        const positionPoint = new THREE.Vector3();
        const lookPoint = new THREE.Vector3();

        timelineRef.current = gsap.to(proxy, {
            progress: 1,
            duration,
            ease,
            onUpdate: () => {
                positionCurve.getPoint(proxy.progress, positionPoint);
                lookCurve.getPoint(proxy.progress, lookPoint);
                camera.position.copy(positionPoint);
                camera.lookAt(lookPoint);
            },
            onComplete
        });
    }, [camera]);

    const startArrival = useCallback((destination) => {
        const doorWorldZ = getTrainDestinationWorldZ(destination);
        const sideDirection = getTrainSideDirection(destination);
        const galleryEntryPose = destination.roomId === 'gallery'
            ? getTrainGalleryEntryPose({ sideDirection, doorWorldZ })
            : null;
        const startPosition = camera.position.clone();
        const startDirection = new THREE.Vector3();
        camera.getWorldDirection(startDirection);
        const startLook = startPosition.clone().add(startDirection.multiplyScalar(10));
        const alignmentPosition = galleryEntryPose
            ? new THREE.Vector3(
                galleryEntryPose.start.position.x,
                galleryEntryPose.start.position.y,
                galleryEntryPose.start.position.z
            )
            : new THREE.Vector3(0, CAMERA_HEIGHT, doorWorldZ);
        const alignmentLook = galleryEntryPose
            ? alignmentPosition.clone().add(new THREE.Vector3(
                galleryEntryPose.direction.x,
                galleryEntryPose.direction.y,
                galleryEntryPose.direction.z
            ).multiplyScalar(10))
            : new THREE.Vector3(sideDirection * 10, 0.05, doorWorldZ);

        activeDestinationRef.current = destination;
        onActiveDestinationChange(destination.id);
        setCameraOverride(true);
        setPhase(TRAIN_JOURNEY_PHASES.ARRIVING);

        playCameraCurve({
            positions: [
                startPosition,
                new THREE.Vector3(0, CAMERA_HEIGHT, doorWorldZ + 4.2),
                alignmentPosition
            ],
            lookTargets: [
                startLook,
                new THREE.Vector3(sideDirection * 3.8, 0.08, doorWorldZ - 2.2),
                alignmentLook
            ],
            duration: 2.65,
            onComplete: () => setPhase(TRAIN_JOURNEY_PHASES.DOOR_OPENING)
        });
    }, [camera, onActiveDestinationChange, playCameraCurve, setCameraOverride, setPhase]);

    const startDisembark = useCallback(() => {
        const destination = activeDestinationRef.current;
        if (!destination) return;

        const doorWorldZ = getTrainDestinationWorldZ(destination);
        const sideDirection = getTrainSideDirection(destination);
        const destinationLookZ = getDestinationEntryLookZ({
            roomId: destination.roomId,
            doorWorldZ
        });

        if (destination.roomId === 'gallery') {
            const galleryEntryPose = getTrainGalleryEntryPose({
                sideDirection,
                doorWorldZ
            });
            const endPosition = galleryEntryPose.end.position;
            const lookDirection = new THREE.Vector3(
                galleryEntryPose.direction.x,
                galleryEntryPose.direction.y,
                galleryEntryPose.direction.z
            );

            setPhase(TRAIN_JOURNEY_PHASES.DISEMBARKING);
            timelineRef.current?.kill();
            if (roomCommitTimerRef.current) {
                window.clearTimeout(roomCommitTimerRef.current);
            }

            applyOriginalGalleryProjection(camera);
            camera.scale.set(1, 1, 1);
            camera.updateProjectionMatrix();
            camera.lookAt(camera.position.clone().add(lookDirection));

            // This is the original DoorSection Gallery flight: one straight
            // eight-unit move with the original duration and easing. The train
            // door changes only the world-space origin of that same motion.
            timelineRef.current = gsap.to(camera.position, {
                x: endPosition.x,
                y: endPosition.y,
                z: endPosition.z,
                duration: ORIGINAL_GALLERY_CAMERA.duration,
                ease: ORIGINAL_GALLERY_CAMERA.ease,
                onComplete: () => {
                    const finalLook = new THREE.Vector3(
                        endPosition.x,
                        endPosition.y,
                        endPosition.z
                    ).add(lookDirection.multiplyScalar(10));
                    camera.lookAt(finalLook);
                    setPhase(TRAIN_JOURNEY_PHASES.DESTINATION);
                    roomCommitTimerRef.current = window.setTimeout(() => {
                        onEnterRoom?.(destination.roomId);
                    }, ORIGINAL_GALLERY_CAMERA.roomCommitDelayMs);
                }
            });
            return;
        }

        const startPosition = camera.position.clone();
        const startDirection = new THREE.Vector3();
        camera.getWorldDirection(startDirection);
        const startLook = startPosition.clone().add(startDirection.multiplyScalar(10));

        setPhase(TRAIN_JOURNEY_PHASES.DISEMBARKING);
        playCameraCurve({
            positions: [
                startPosition,
                new THREE.Vector3(sideDirection * 2.7, CAMERA_HEIGHT, doorWorldZ),
                new THREE.Vector3(sideDirection * 4.35, CAMERA_HEIGHT, doorWorldZ),
                new THREE.Vector3(sideDirection * DESTINATION_CAMERA_X, CAMERA_HEIGHT, doorWorldZ)
            ],
            lookTargets: [
                startLook,
                new THREE.Vector3(sideDirection * 10, 0.05, doorWorldZ),
                new THREE.Vector3(sideDirection * 12, 0.05, doorWorldZ),
                new THREE.Vector3(sideDirection * 14, 0.05, destinationLookZ)
            ],
            duration: 2.5,
            ease: 'sine.inOut',
            onComplete: () => {
                setPhase(TRAIN_JOURNEY_PHASES.DESTINATION);
                onEnterRoom?.(destination.roomId);
            }
        });
    }, [camera, onEnterRoom, playCameraCurve, setPhase]);

    const startReturn = useCallback(() => {
        const destination = activeDestinationRef.current;
        if (!destination) return;

        const doorWorldZ = getTrainDestinationWorldZ(destination);
        const sideDirection = getTrainSideDirection(destination);
        const startPosition = camera.position.clone();
        const startDirection = new THREE.Vector3();
        camera.getWorldDirection(startDirection);
        const startLook = startPosition.clone().add(startDirection.multiplyScalar(10));

        setPhase(TRAIN_JOURNEY_PHASES.RETURNING);
        playCameraCurve({
            positions: [
                startPosition,
                new THREE.Vector3(sideDirection * 6.8, CAMERA_HEIGHT, doorWorldZ),
                new THREE.Vector3(sideDirection * 4.35, CAMERA_HEIGHT, doorWorldZ),
                new THREE.Vector3(sideDirection * 2.7, CAMERA_HEIGHT, doorWorldZ),
                new THREE.Vector3(0, CAMERA_HEIGHT, doorWorldZ - 2.2)
            ],
            lookTargets: [
                startLook,
                new THREE.Vector3(sideDirection * 3.5, 0.05, doorWorldZ),
                new THREE.Vector3(sideDirection * 1.2, 0.05, doorWorldZ),
                new THREE.Vector3(sideDirection * -3.5, 0.05, doorWorldZ),
                new THREE.Vector3(0, 0.1, doorWorldZ - 12)
            ],
            duration: 2.85,
            ease: 'sine.inOut',
            onComplete: () => {
                camera.position.set(0, CAMERA_HEIGHT, doorWorldZ - 2.2);
                camera.lookAt(0, 0.1, doorWorldZ - 12);
                onExitRoom?.(destination.roomId);
                setPhase(TRAIN_JOURNEY_PHASES.DEPARTING);
            }
        });
    }, [camera, onExitRoom, playCameraCurve, setPhase]);

    const handleDestinationRequest = useCallback((destinationId) => {
        if (!active || phaseRef.current !== TRAIN_JOURNEY_PHASES.RIDING) return false;

        const destination = TRAIN_DESTINATIONS.find(({ id }) => id === destinationId);
        if (!destination) return false;

        const doorWorldZ = getTrainDestinationWorldZ(destination);
        if (Math.abs(camera.position.z - doorWorldZ) > destination.interactionDistance) {
            return false;
        }

        startArrival(destination);
        return true;
    }, [active, camera, startArrival]);

    const handleIntent = useCallback((intent) => {
        if (
            intent === 'room-exit'
            && phaseRef.current === TRAIN_JOURNEY_PHASES.DESTINATION
        ) {
            startReturn();
            return true;
        }

        const action = getJourneyIntent(phaseRef.current, intent);

        if (action === 'disembark') {
            startDisembark();
            return true;
        }

        return false;
    }, [startDisembark, startReturn]);

    useEffect(() => {
        intentHandlerRef.current = handleIntent;
        return () => {
            if (intentHandlerRef.current === handleIntent) {
                intentHandlerRef.current = null;
            }
        };
    }, [handleIntent, intentHandlerRef]);

    useEffect(() => {
        destinationRequestRef.current = handleDestinationRequest;
        return () => {
            if (destinationRequestRef.current === handleDestinationRequest) {
                destinationRequestRef.current = null;
            }
        };
    }, [destinationRequestRef, handleDestinationRequest]);

    useEffect(() => {
        if (phase === TRAIN_JOURNEY_PHASES.DOOR_OPENING) {
            phaseTimerRef.current = window.setTimeout(() => {
                setPhase(TRAIN_JOURNEY_PHASES.DOOR_OPEN);
            }, 1050);
        }

        if (phase === TRAIN_JOURNEY_PHASES.DEPARTING) {
            phaseTimerRef.current = window.setTimeout(() => {
                setCameraOverride(false);
                setPhase(TRAIN_JOURNEY_PHASES.RIDING);
                activeDestinationRef.current = null;
                onActiveDestinationChange(null);
            }, 1050);
        }

        return () => {
            if (phaseTimerRef.current) window.clearTimeout(phaseTimerRef.current);
        };
    }, [onActiveDestinationChange, phase, setCameraOverride, setPhase]);

    useEffect(() => () => {
        timelineRef.current?.kill();
        if (phaseTimerRef.current) window.clearTimeout(phaseTimerRef.current);
        if (roomCommitTimerRef.current) window.clearTimeout(roomCommitTimerRef.current);
    }, []);

    return null;
};

export default TrainJourneyController;
