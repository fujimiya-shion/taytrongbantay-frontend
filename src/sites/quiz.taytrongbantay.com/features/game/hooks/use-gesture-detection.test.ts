// @vitest-environment jsdom
import { act, renderHook } from "@testing-library/react";
import { expect, it, vi } from "vitest";

import { type DetectorKind, type GestureDetector, createGestureDetector } from "../lib/gesture-detector";
import { useDetectionStore } from "../stores/detection.store";
import { useGestureDetection } from "./use-gesture-detection";

vi.mock("../lib/gesture-detector", () => ({ createGestureDetector: vi.fn() }));

function options() {
    return {
        active: true,
        kind: "face" as DetectorKind,
        videoRef: { current: null },
        onSample: vi.fn(),
        onReset: vi.fn(),
    };
}

it("closes a model that arrives after the camera view leaves", async () => {
    let complete!: (detector: GestureDetector) => void;
    const load = vi.mocked(createGestureDetector);
    load.mockReset().mockImplementation(() => new Promise((resolve) => { complete = resolve; }));
    const detector = { detect: vi.fn(), close: vi.fn() };
    const args = options();
    const { rerender, unmount } = renderHook((props) => useGestureDetection(props), { initialProps: args });
    rerender({ ...args, onSample: vi.fn() });
    expect(load).toHaveBeenCalledOnce();
    unmount();
    await act(async () => { complete(detector); });
    expect(detector.close).toHaveBeenCalledOnce();
    expect(useDetectionStore.getState().status).toBe("loading");
});

it("reports active model download failure to the camera fallback", async () => {
    vi.mocked(createGestureDetector).mockReset().mockRejectedValue(new Error("CDN not available"));
    const args = options();
    renderHook(() => useGestureDetection(args));
    await act(async () => {});
    expect(args.onReset).toHaveBeenCalledOnce();
    expect(useDetectionStore.getState().status).toBe("failed");
});

it("releases the previous detector when the selected game changes", async () => {
    const face = { detect: vi.fn(), close: vi.fn() };
    const hand = { detect: vi.fn(), close: vi.fn() };
    const load = vi.mocked(createGestureDetector).mockReset()
        .mockResolvedValueOnce(face).mockResolvedValueOnce(hand);
    const args = options();
    const { rerender, unmount } = renderHook((props) => useGestureDetection(props), { initialProps: args });
    await act(async () => {});
    rerender({ ...args, kind: "hand" });
    await act(async () => {});

    expect(load.mock.calls).toEqual([["face"], ["hand"]]);
    expect(face.close).toHaveBeenCalledOnce();
    expect(hand.close).not.toHaveBeenCalled();
    unmount();
    expect(hand.close).toHaveBeenCalledOnce();
});
