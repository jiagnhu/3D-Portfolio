// Camera values reconstructed from the original Gallery DoorSection entry.
// Keep this module framework-free so the train adapter and regression tests
// consume one source of truth without duplicating the legacy camera math.
export const ORIGINAL_GALLERY_CAMERA = Object.freeze({
    fov: 60,
    near: 0.1,
    far: 150,
    enterDistance: 8,
    duration: 1.5,
    ease: 'power2.inOut',
    contentDelay: 0.2,
    contentDuration: 2.5,
    roomCommitDelayMs: 250
});

const WALL_X_OUTER = 3.5;
const WALL_X_INNER = 1.7;
const DOOR_Z_SPAN = 4;
const DOOR_ALIGN_X = 1.2;
const DOOR_LOOK_ANGLE = Math.PI * 0.334;
const MAX_TILT_EXTRA = 0.1;
const ROOM_PARENT_Y = -0.4;
const ORIGINAL_CAMERA_Y = 0.2;

export const TRAIN_ROOM_PORTAL = Object.freeze({
    wallX: 3.5,
    roomParentY: -0.32
});

export const applyOriginalGalleryProjection = (camera) => {
    Object.assign(camera, {
        fov: ORIGINAL_GALLERY_CAMERA.fov,
        near: ORIGINAL_GALLERY_CAMERA.near,
        far: ORIGINAL_GALLERY_CAMERA.far
    });
};

const rotateY = ({ x, y, z }, angle) => ({
    x: (Math.cos(angle) * x) + (Math.sin(angle) * z),
    y,
    z: (-Math.sin(angle) * x) + (Math.cos(angle) * z)
});

export const getOriginalGalleryRoomLocalPose = () => {
    const wallDx = WALL_X_OUTER - WALL_X_INNER;
    const wallLength = Math.hypot(wallDx, DOOR_Z_SPAN);
    const roomRotation = (
        (Math.PI / 2)
        - (Math.atan2(wallDx, DOOR_Z_SPAN) + MAX_TILT_EXTRA)
    );
    const wallScaleX = (
        (DOOR_Z_SPAN - 0.01)
        / (wallLength * Math.abs(Math.sin(roomRotation)))
    );
    const cameraFromPivotX = DOOR_ALIGN_X + WALL_X_OUTER;
    const start = {
        x: ((Math.cos(roomRotation) * cameraFromPivotX) / wallScaleX) - (wallLength / 2),
        y: ORIGINAL_CAMERA_Y - ROOM_PARENT_Y,
        z: Math.sin(roomRotation) * cameraFromPivotX
    };
    const worldDirection = {
        x: -Math.sin(DOOR_LOOK_ANGLE),
        y: 0,
        z: -Math.cos(DOOR_LOOK_ANGLE)
    };
    const direction = {
        x: (
            (Math.cos(roomRotation) * worldDirection.x)
            - (Math.sin(roomRotation) * worldDirection.z)
        ) / wallScaleX,
        y: 0,
        z: (
            (Math.sin(roomRotation) * worldDirection.x)
            + (Math.cos(roomRotation) * worldDirection.z)
        )
    };
    const end = {
        x: start.x + (direction.x * ORIGINAL_GALLERY_CAMERA.enterDistance),
        y: start.y,
        z: start.z + (direction.z * ORIGINAL_GALLERY_CAMERA.enterDistance)
    };

    return {
        start: { position: start },
        end: { position: end },
        direction
    };
};

export const getTrainGalleryEntryPose = ({
    sideDirection,
    doorWorldZ,
    portalWallX = TRAIN_ROOM_PORTAL.wallX,
    portalRoomParentY = TRAIN_ROOM_PORTAL.roomParentY
}) => {
    const localPose = getOriginalGalleryRoomLocalPose();
    const portalRotationY = sideDirection * -Math.PI / 2;
    const portalOrigin = {
        x: sideDirection * portalWallX,
        y: portalRoomParentY,
        z: doorWorldZ
    };
    const mapPosition = (position) => {
        const rotated = rotateY(position, portalRotationY);
        return {
            x: portalOrigin.x + rotated.x,
            y: portalOrigin.y + rotated.y,
            z: portalOrigin.z + rotated.z
        };
    };

    return {
        start: { position: mapPosition(localPose.start.position) },
        end: { position: mapPosition(localPose.end.position) },
        direction: rotateY(localPose.direction, portalRotationY)
    };
};
