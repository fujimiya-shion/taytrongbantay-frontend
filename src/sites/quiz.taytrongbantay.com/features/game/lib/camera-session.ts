export type CameraStatus = "idle" | "requesting" | "active" | "unavailable" | "permissionDenied" | "notFound";

export const CAMERA_VIDEO_CONSTRAINTS: MediaTrackConstraints = {
    facingMode: "user",
    width: { ideal: 640 },
    height: { ideal: 480 },
};

/** react-webcam owns the stream. This controller guards callbacks and watches for device loss. */
export function createCameraSession(update: (status: CameraStatus, requestId: number) => void) {
    let requestId = 0;
    let stopWatching: (() => void) | undefined;

    function disposeListener() {
        stopWatching?.();
        stopWatching = undefined;
    }

    function invalidate(status: "idle" | "unavailable" | "permissionDenied" | "notFound") {
        disposeListener();
        update(status, ++requestId);
    }

    return {
        start() {
            disposeListener();
            update("requesting", ++requestId);
        },
        receive(id: number, stream: MediaStream) {
            if (id !== requestId) return;
            const tracks = stream.getTracks();
            const ended = () => {
                if (id === requestId) invalidate("unavailable");
            };
            disposeListener();
            for (const track of tracks) track.addEventListener("ended", ended);
            stopWatching = () => {
                for (const track of tracks) track.removeEventListener("ended", ended);
            };
            update("active", id);
        },
        fail(id: number, error?: string | DOMException) {
            if (id !== requestId) return;
            const reason = typeof error === "string" ? undefined : error?.name;
            invalidate(reason === "NotAllowedError" ? "permissionDenied" : reason === "NotFoundError" ? "notFound" : "unavailable");
        },
        stop() {
            invalidate("idle");
        },
        dispose() {
            requestId++;
            disposeListener();
        },
    };
}
