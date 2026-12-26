import { useEffect, useEffectEvent, type RefObject } from "react";

import { createDetectionLoop } from "../lib/detection-loop";
import { createGestureDetector, type DetectionSample, type DetectorKind, type GestureDetector } from "../lib/gesture-detector";

interface DetectionOptions {
    active: boolean;
    kind: DetectorKind;
    videoRef: RefObject<HTMLVideoElement | null>;
    onSample(sample: DetectionSample): void;
    onReset(): void;
    onFailure(): void;
    onFps(fps: number): void;
}

export function useGestureDetection({ active, kind, videoRef, onSample, onReset, onFailure, onFps }: DetectionOptions) {
    const sample = useEffectEvent(onSample);
    const reset = useEffectEvent(onReset);
    const fail = useEffectEvent(onFailure);
    const fps = useEffectEvent(onFps);

    useEffect(() => {
        if (!active) return;

        let disposed = false;
        let detector: GestureDetector | undefined;
        let frame = 0;
        let loop: ReturnType<typeof createDetectionLoop> | undefined;

        function stop() {
            disposed = true;
            cancelAnimationFrame(frame);
            detector?.close();
            detector = undefined;
        }

        function draw(at: number) {
            const video = videoRef.current;
            try {
                if (video && !document.hidden) loop?.frame(video, at);
            } catch {
                stop();
                reset();
                fail();
                return;
            }
            frame = requestAnimationFrame(draw);
        }

        function visibilityChanged() {
            if (document.hidden) {
                cancelAnimationFrame(frame);
                loop?.suspend();
            } else if (!disposed && loop) {
                frame = requestAnimationFrame(draw);
            }
        }

        createGestureDetector(kind).then((loaded) => {
            if (disposed) {
                loaded.close();
                return;
            }
            detector = loaded;
            loop = createDetectionLoop(loaded, (value) => sample(value), () => reset(), (value) => fps(value));
            if (!document.hidden) frame = requestAnimationFrame(draw);
        }).catch(() => {
            if (!disposed) {
                stop();
                reset();
                fail();
            }
        });

        document.addEventListener("visibilitychange", visibilityChanged);
        return () => {
            document.removeEventListener("visibilitychange", visibilityChanged);
            stop();
        };
    }, [active, kind, videoRef]);
}
