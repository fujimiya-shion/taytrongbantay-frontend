import type { DetectionSample, GestureDetector } from "./gesture-detector";

export const MAX_SAMPLE_GAP_MS = 200;

export function createCalibration() {
    let visibleSince: number | undefined;
    let previous = -Infinity;
    return (visible: boolean, at: number) => {
        if (!visible || at - previous > MAX_SAMPLE_GAP_MS) visibleSince = undefined;
        previous = at;
        if (!visible) return false;
        visibleSince ??= at;
        return at - visibleSince >= 350;
    };
}

export function createDetectionLoop(
    detector: GestureDetector,
    onSample: (sample: DetectionSample) => void,
    onReset: () => void,
    onFps?: (fps: number) => void,
) {
    let lastFrame = -1;
    let windowStart: number | undefined;
    let completed = 0;
    return {
        frame(video: HTMLVideoElement, at: number) {
            if (video.readyState < 2 || video.currentTime === lastFrame) return;
            lastFrame = video.currentTime;
            const sample = detector.detect(video, at);
            onSample(sample);
            windowStart ??= at;
            if (at - windowStart >= 1000) {
                onFps?.(Math.round(completed * 1000 / (at - windowStart)));
                windowStart = at;
                completed = 0;
            }
            completed++;
        },
        suspend() {
            windowStart = undefined;
            completed = 0;
            onReset();
        },
    };
}
