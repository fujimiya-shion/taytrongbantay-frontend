import { expect, it } from "vitest";
import { createStore } from "zustand/vanilla";

import { detectionStoreCreator } from "./detection.store";

it("tracks model readiness, loading time, visibility and FPS", () => {
    const store = createStore(detectionStoreCreator);
    const { setReady, setVisible, setFps } = store.getState();

    expect(store.getState()).toMatchObject({ status: "loading", loadMs: null, visible: false, fps: null });

    setReady(1200);
    setVisible(true);
    setFps(24);

    expect(store.getState()).toMatchObject({ status: "ready", loadMs: 1200, visible: true, fps: 24 });

    setVisible(false);
    expect(store.getState().visible).toBe(false);
});

it("clears tracking while keeping the loaded model ready", () => {
    const store = createStore(detectionStoreCreator);
    const { setReady, setVisible, setFps, clearTracking } = store.getState();
    setReady(1200);
    setVisible(true);
    setFps(24);

    clearTracking();

    expect(store.getState()).toMatchObject({ status: "ready", loadMs: 1200, visible: false, fps: null });
});

it("clears tracking on failure and keeps the completed load time", () => {
    const store = createStore(detectionStoreCreator);
    const { setReady, setVisible, setFps, setFailed } = store.getState();
    setReady(1200);
    setVisible(true);
    setFps(24);

    setFailed();

    expect(store.getState()).toMatchObject({ status: "failed", loadMs: 1200, visible: false, fps: null });
});

it("resets the loaded model and all tracking data for the next session", () => {
    const store = createStore(detectionStoreCreator);
    const { setReady, setVisible, setFps, reset } = store.getState();
    setReady(1200);
    setVisible(true);
    setFps(24);

    reset();

    expect(store.getState()).toMatchObject({ status: "loading", loadMs: null, visible: false, fps: null });
});
