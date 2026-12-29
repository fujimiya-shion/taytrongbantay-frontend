import { expect, it, vi } from "vitest";
import { createDetectionLoop, createCalibration } from "./detection-loop";

it("processes new decoded frames only and resets on suspension", () => {
    const detect = vi.fn(() => ({ landmarkGroups: [], timestampMs: 0, kind: "face" as const }));
    const onSample = vi.fn();
    const onReset = vi.fn();
    const loop = createDetectionLoop({ detect, close: vi.fn() }, onSample, onReset);
    const video = { readyState: 2, currentTime: 0 } as HTMLVideoElement;
    loop.frame(video, 5);
    loop.frame(video, 6);
    video.currentTime = .04;
    loop.frame(video, 45);
    loop.suspend();
    loop.frame(video, 46);
    expect(detect).toHaveBeenCalledTimes(2);
    expect(onSample).toHaveBeenCalledTimes(2);
    expect(onReset).toHaveBeenCalledOnce();
});

it("calibrates only after continuous visibility", () => {
    const calibration = createCalibration();
    expect(calibration(false, 0)).toBe(false);
    expect(calibration(true, 10)).toBe(false);
    expect(calibration(true, 100)).toBe(false);
    expect(calibration(false, 110)).toBe(false);
    for (const t of [120, 220, 320, 420]) expect(calibration(true, t)).toBe(false);
    expect(calibration(true, 470)).toBe(true);
});
