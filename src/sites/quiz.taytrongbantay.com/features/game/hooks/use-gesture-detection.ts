import { useEffect, useEffectEvent, type RefObject } from "react";

import { createCalibration, createDetectionLoop } from "../lib/detection-loop";
import { createGestureDetector, type DetectionSample, type DetectorKind, type GestureDetector } from "../lib/gesture-detector";
import { useDetectionStore } from "../stores/detection.store";

interface DetectionOptions {
    active: boolean;
    kind: DetectorKind;
    videoRef: RefObject<HTMLVideoElement | null>;
    onSample?(sample: DetectionSample): void;
    onReset?(): void;
}

export function useGestureDetection({ active, kind, videoRef, onSample, onReset }: DetectionOptions) {
    const sample = useEffectEvent((value: DetectionSample) => onSample?.(value));
    const reset = useEffectEvent(() => onReset?.());

    useEffect(() => {
        if (!active) return;

        const state = useDetectionStore.getState();
        state.reset();
        const startedAt = performance.now();
        let calibrate = createCalibration();
        let disposed = false;
        let detector: GestureDetector | undefined;
        let frame: number | undefined;
        let loop: ReturnType<typeof createDetectionLoop> | undefined;

        function cancelFrame() {
            if (frame !== undefined) cancelAnimationFrame(frame);
            frame = undefined;
        }

        function stop() {
            disposed = true;
            cancelFrame();
            detector?.close();
            detector = undefined;
        }

        function schedule() {
            if (!disposed && loop && !document.hidden && frame === undefined) frame = requestAnimationFrame(draw);
        }

        function handleReset() {
            calibrate = createCalibration();
            state.clearTracking();
            reset();
        }

        function draw(at: number) {
            frame = undefined;
            const video = videoRef.current;
            try {
                if (video && !document.hidden) loop?.frame(video, at);
            } catch {
                stop();
                handleReset();
                state.setFailed();
                return;
            }
            schedule();
        }

        function visibilityChanged() {
            if (document.hidden) {
                cancelFrame();
                loop?.suspend();
            } else {
                schedule();
            }
        }

        createGestureDetector(kind).then((loaded) => {
            if (disposed) {
                loaded.close();
                return;
            }
            detector = loaded;
            loop = createDetectionLoop(loaded, (value) => {
                state.setVisible(calibrate(value.landmarkGroups.some((group) => group.length > 0), value.timestampMs));
                sample(value);
            }, handleReset, state.setFps);
            state.setReady(Math.round(performance.now() - startedAt));
            schedule();
        }).catch(() => {
            if (!disposed) {
                stop();
                handleReset();
                state.setFailed();
            }
        });

        document.addEventListener("visibilitychange", visibilityChanged);
        return () => {
            document.removeEventListener("visibilitychange", visibilityChanged);
            stop();
            state.reset();
        };
    }, [active, kind, videoRef]);
}
