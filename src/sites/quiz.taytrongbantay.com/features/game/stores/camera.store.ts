import { create, type StateCreator } from "zustand";

import type { CameraStatus } from "../lib/camera-session";

interface CameraState {
    hasVideoInput: boolean | null;
    status: CameraStatus;
    requestId: number;
}

interface CameraStore extends CameraState {
    updateSession(status: CameraStatus, requestId: number): void;
    updateVideoInput(detected: boolean | null): void;
    reset(): void;
}

const initialState: CameraState = { hasVideoInput: null, status: "idle", requestId: 0 };

export const cameraStoreCreator: StateCreator<CameraStore> = (set) => ({
    ...initialState,
    updateSession(status, requestId) {
        set(({ hasVideoInput }) => {
            if (status === "active" || status === "permissionDenied") {
                return { status, requestId, hasVideoInput: true };
            }
            if (status === "notFound") {
                return { status, requestId, hasVideoInput: hasVideoInput === true };
            }
            return { status, requestId };
        });
    },
    updateVideoInput(detected) {
        set((state) => {
            if (detected === null || state.hasVideoInput === true || state.hasVideoInput === detected) return state;
            return { hasVideoInput: detected };
        });
    },
    reset() {
        set(initialState);
    },
});

export const useCameraStore = create<CameraStore>()(cameraStoreCreator);
