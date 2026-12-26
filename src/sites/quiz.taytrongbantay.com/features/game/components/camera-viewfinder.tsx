import { useTranslations } from "next-intl";
import { useCallback, type RefObject } from "react";
import Webcam from "react-webcam";

import { CAMERA_MIRRORED } from "../lib/camera-orientation";
import { CAMERA_VIDEO_CONSTRAINTS, type CameraStatus } from "../lib/camera-session";
import styles from "./camera-viewfinder.module.css";

export interface CameraViewfinderProps {
    status: CameraStatus;
    requestId: number;
    onUserMedia(id: number, stream: MediaStream): void;
    onUserMediaError(id: number, error: string | DOMException): void;
    videoRef: RefObject<HTMLVideoElement | null>;
    compact: boolean;
    ready: boolean;
    tracking: boolean;
    progress: number;
    fps: number | null;
    pointer: { x: number; y: number; aspect: number } | null;
}

export function CameraViewfinder({ status, requestId, onUserMedia, onUserMediaError, videoRef, compact, ready, tracking, progress, fps, pointer }: CameraViewfinderProps) {
    const t = useTranslations("quiz.game.preview");
    const attachVideo = useCallback((webcam: Webcam | null) => {
        videoRef.current = webcam?.video ?? null;
    }, [videoRef]);
    const active = status === "active";
    const requesting = status === "requesting";
    const scanning = !ready || !tracking;
    const holding = active && !scanning && progress > 0;
    const heldPercent = Math.round(progress * 100);
    const statusLabel = requesting ? "viewfinderRequesting" : scanning ? "viewfinderScanning" : holding ? "viewfinderHolding" : "viewfinderReady";

    return (
        <div hidden={!active && !requesting}
            className={`w-full overflow-hidden rounded-card border-2 border-ink bg-surface text-ink shadow-hard ${compact ? "max-w-md" : "max-w-xl"}`}
        >
            <div className="relative aspect-video overflow-hidden bg-secondary [container-type:size]">
                {(active || requesting) && (
                    <Webcam key={requestId} ref={attachVideo} aria-label={t("cameraPreview")}
                        mirrored={CAMERA_MIRRORED} audio={false} videoConstraints={CAMERA_VIDEO_CONSTRAINTS}
                        className="absolute inset-0 h-full w-full object-contain"
                        onUserMedia={(stream) => onUserMedia(requestId, stream)}
                        onUserMediaError={(error) => onUserMediaError(requestId, error)}
                    />
                )}
                <div aria-hidden="true" className={`pointer-events-none absolute inset-x-[19%] inset-y-[17%] ${scanning ? "border-accent" : "border-success-soft"}`}>
                    <span className="absolute top-0 left-0 size-6 rounded-tl-lg border-t-4 border-l-4 border-inherit" />
                    <span className="absolute top-0 right-0 size-6 rounded-tr-lg border-t-4 border-r-4 border-inherit" />
                    <span className="absolute bottom-0 left-0 size-6 rounded-bl-lg border-b-4 border-l-4 border-inherit" />
                    <span className="absolute right-0 bottom-0 size-6 rounded-br-lg border-r-4 border-b-4 border-inherit" />
                    {scanning && <span className={`absolute right-1 left-1 h-0.5 bg-accent ${styles.scanLine}`} />}
                </div>
                {active && pointer && (
                    <div aria-hidden="true" className="pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2"
                        style={{ width: `min(100cqw, ${pointer.aspect * 100}cqh)`, aspectRatio: pointer.aspect }}
                    >
                        <span className="absolute size-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-ink bg-accent shadow-hard-sm"
                            style={{ left: `${pointer.x * 100}%`, top: `${pointer.y * 100}%` }}
                        />
                    </div>
                )}
                {active && fps !== null && (
                    <span className="absolute top-2 right-2 rounded-full bg-ink/80 px-2 py-1 text-xs font-bold text-white tabular-nums">
                        {t("viewfinderFps", { fps })}
                    </span>
                )}
            </div>
            <div className="flex items-center justify-between gap-2 p-2.5 text-sm font-bold">
                <p role="status" className="flex min-w-0 items-center gap-2">
                    <span aria-hidden="true" className={`size-2.5 shrink-0 rounded-full border border-ink ${scanning ? "bg-accent motion-safe:animate-pulse" : "bg-success"}`} />
                    {t(statusLabel)}
                </p>
                {holding && <span className="tabular-nums">{t("viewfinderPercent", { percent: heldPercent })}</span>}
            </div>
            {holding && (
                <div aria-hidden="true" className="h-1.5 bg-secondary-soft">
                    <div className="h-full bg-brand-strong motion-safe:transition-[width] motion-safe:duration-150"
                        style={{ width: `${heldPercent}%` }}
                    />
                </div>
            )}
        </div>
    );
}
