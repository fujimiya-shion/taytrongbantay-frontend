import { expect, it, vi } from "vitest";

import { createCameraSession } from "./camera-session";

function streamWithTrack() {
    const track = new EventTarget();
    return { track, stream: { getTracks: () => [track] } as unknown as MediaStream };
}

it("reports device loss for the active stream", () => {
    const { track, stream } = streamWithTrack();
    const update = vi.fn();
    const camera = createCameraSession(update);
    camera.start();
    expect(update).toHaveBeenLastCalledWith("requesting", 1);
    camera.receive(1, stream);
    expect(update).toHaveBeenLastCalledWith("active", 1);
    track.dispatchEvent(new Event("ended"));
    expect(update).toHaveBeenLastCalledWith("unavailable", 2);
});

it("ignores late camera callbacks after a switch to pointer input", () => {
    const update = vi.fn();
    const camera = createCameraSession(update);
    camera.start();
    camera.stop();
    camera.receive(1, streamWithTrack().stream);
    camera.fail(1);
    expect(update.mock.calls).toEqual([["requesting", 1], ["idle", 2]]);
});

it("removes device listeners when disposed", () => {
    const { track, stream } = streamWithTrack();
    const update = vi.fn();
    const camera = createCameraSession(update);
    camera.start();
    camera.receive(1, stream);
    camera.dispose();
    track.dispatchEvent(new Event("ended"));
    expect(update).toHaveBeenLastCalledWith("active", 1);
});
