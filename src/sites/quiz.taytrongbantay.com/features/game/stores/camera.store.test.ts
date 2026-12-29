import { expect, it } from "vitest";
import { createStore } from "zustand/vanilla";

import { cameraStoreCreator } from "./camera.store";

it("keeps a known camera available after permission is denied or the device disconnects", () => {
    const camera = createStore(cameraStoreCreator);
    camera.getState().updateSession("requesting", 1);
    expect(camera.getState()).toMatchObject({ status: "requesting", requestId: 1, hasVideoInput: null });

    camera.getState().updateSession("permissionDenied", 2);
    camera.getState().updateVideoInput(false);
    camera.getState().updateSession("notFound", 3);

    expect(camera.getState()).toMatchObject({ status: "notFound", requestId: 3, hasVideoInput: true });
});

it("reports a missing camera and resets all camera state when leaving the page", () => {
    const camera = createStore(cameraStoreCreator);
    camera.getState().updateVideoInput(null);
    expect(camera.getState().hasVideoInput).toBeNull();

    camera.getState().updateSession("notFound", 2);
    expect(camera.getState().hasVideoInput).toBe(false);

    camera.getState().reset();
    expect(camera.getState()).toMatchObject({ status: "idle", requestId: 0, hasVideoInput: null });
});
