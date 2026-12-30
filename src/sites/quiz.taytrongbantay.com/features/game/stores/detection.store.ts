import { create, type StateCreator } from "zustand";

import type { DetectionStatus } from "../lib/game-play";

interface DetectionState {
    status: DetectionStatus;
    loadMs: number | null;
    fps: number | null;
    visible: boolean;
}

interface DetectionStore extends DetectionState {
    setReady(loadMs: number): void;
    setFailed(): void;
    setVisible(visible: boolean): void;
    setFps(fps: number): void;
    clearTracking(): void;
    reset(): void;
}

const initialState: DetectionState = { status: "loading", loadMs: null, fps: null, visible: false };

export const detectionStoreCreator: StateCreator<DetectionStore> = (set) => ({
    ...initialState,
    setReady: (loadMs) => set({ status: "ready", loadMs }),
    setFailed: () => set({ status: "failed", fps: null, visible: false }),
    setVisible: (visible) => set((state) => state.visible === visible ? state : { visible }),
    setFps: (fps) => set({ fps }),
    clearTracking: () => set({ fps: null, visible: false }),
    reset: () => set(initialState),
});

export const useDetectionStore = create<DetectionStore>()(detectionStoreCreator);
