import { useTranslations } from "next-intl";
import type { RefObject } from "react";

import { OptionDropdown } from "../../../components/option-dropdown";
import { CameraViewfinder } from "./camera-viewfinder";
import { GameInputHint } from "./game-input-hint";
import type { CameraViewfinderProps } from "./camera-viewfinder";
import type { PointerCalibrationStep } from "../lib/camera-orientation";
import type { CameraStatus } from "../lib/camera-session";
import type { GamePreviewMode } from "../../../repositories/game-preview/game-preview.repository.interface";

export const gameButton = "min-h-11 rounded-full border-2 border-ink bg-surface px-4 font-bold text-ink shadow-hard-sm disabled:opacity-60";

interface CameraSetupProps {
    status: CameraStatus;
    requestId: number;
    onUserMedia(id: number, stream: MediaStream): void;
    onUserMediaError(id: number, error: string | DOMException): void;
    failed: boolean;
    ready: boolean;
    tracking: boolean;
    progress: number;
    fps: number | null;
    pointerStep: PointerCalibrationStep;
    mirrored: boolean;
    pointer: CameraViewfinderProps["pointer"];
    mode: GamePreviewMode;
    compact?: boolean;
    videoRef: RefObject<HTMLVideoElement | null>;
}

export function CameraSetup({ status, requestId, onUserMedia, onUserMediaError, failed, ready, tracking, progress, fps, pointerStep, mirrored, pointer, mode, compact = false, videoRef }: CameraSetupProps) {
    const t = useTranslations("quiz.game.preview");
    const active = status === "active";
    const fingerCount = mode === "fingerCount";
    const aligned = ready && tracking;
    const hint = mode === "face" ? (aligned ? "faceSetupReady" : "faceAlign")
        : fingerCount ? (aligned ? "fingerCountSetupReady" : "fingerCountAlign")
            : pointerStep === "left" ? "handCalibrateLeft"
                : pointerStep === "return" ? "handCalibrateReturn" : aligned ? "handSetupReady" : "handAlign";
    return (
        <section className="flex w-full min-w-0 flex-col items-center gap-3 text-center">
            <CameraViewfinder status={status} requestId={requestId} onUserMedia={onUserMedia} onUserMediaError={onUserMediaError} videoRef={videoRef} compact={compact} ready={ready} tracking={tracking} progress={progress} fps={fps}
                mirrored={mirrored} pointer={pointer} />
            {status === "permissionDenied" && <GameInputHint text={t("cameraPermissionDenied")} tone="prepare" />}
            {(failed || status === "unavailable" || status === "notFound") && <GameInputHint text={t("unavailable")} tone="prepare" />}
            {active && (!compact || !aligned) && <GameInputHint text={t(hint)} tone="prepare" />}
        </section>
    );
}

export function GameRecognitionSelect({ mode, onMode }: { mode: GamePreviewMode; onMode(mode: GamePreviewMode): void }) {
    const t = useTranslations("quiz.game.preview");
    return (
        <div className="w-full rounded-card border-2 border-ink bg-surface p-3 text-center text-ink shadow-hard-sm">
            <p className="mb-2 text-sm font-extrabold">{t("detector")}</p>
            <OptionDropdown<GamePreviewMode> label={t("detector")} value={mode} onChange={onMode}
                options={[
                    { value: "face", label: t("face"), description: t("detectorFaceDescription") },
                    { value: "hand", label: t("hand"), description: t("detectorHandDescription") },
                    { value: "fingerCount", label: t("fingerCount"), description: t("detectorFingerCountDescription") },
                ]}
            />
        </div>
    );
}
