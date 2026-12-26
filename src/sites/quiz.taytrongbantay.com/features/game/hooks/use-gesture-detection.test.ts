// @vitest-environment jsdom
import { act, renderHook } from "@testing-library/react";
import { expect, it, vi } from "vitest";

import { type GestureDetector, createGestureDetector } from "../lib/gesture-detector";
import { useGestureDetection } from "./use-gesture-detection";

vi.mock("../lib/gesture-detector", () => ({ createGestureDetector: vi.fn() }));

function options() {
    return {
        active: true,
        kind: "face" as const,
        videoRef: { current: null },
        onSample: vi.fn(),
        onReset: vi.fn(),
        onFailure: vi.fn(),
        onFps: vi.fn(),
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
    expect(args.onFailure).not.toHaveBeenCalled();
});

it("reports active model download failure to the camera fallback", async () => {
    vi.mocked(createGestureDetector).mockReset().mockRejectedValue(new Error("CDN not available"));
    const args = options();
    renderHook(() => useGestureDetection(args));
    await act(async () => {});
    expect(args.onReset).toHaveBeenCalledOnce();
    expect(args.onFailure).toHaveBeenCalledOnce();
});
