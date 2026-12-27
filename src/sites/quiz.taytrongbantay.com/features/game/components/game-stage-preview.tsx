"use client";

import { useTranslations } from "next-intl";
import { useCallback, useRef } from "react";

import { FeedbackBadge } from "@/sites/quiz.taytrongbantay.com/components/feedback-badge";
import { Panel } from "@/sites/quiz.taytrongbantay.com/components/panel";

import { useGameCamera } from "../hooks/use-game-camera";
import { CameraViewfinder } from "./camera-viewfinder";

const buttonClass = "min-h-11 rounded-full border-2 border-ink px-4 font-bold shadow-hard-sm active:translate-y-0.5 active:shadow-none";

/** Màn thử camera bên trong layout game của route phát triển. */
export function GameStagePreview() {
    const t = useTranslations("quiz.game.preview");
    const { status, requestId, videoRef, hasVideoInput, start, stop, receive, fail } = useGameCamera();
    const restoreFocus = useRef(false);
    const focusStart = useCallback((button: HTMLButtonElement | null) => {
        if (button && restoreFocus.current) {
            restoreFocus.current = false;
            button.focus();
        }
    }, []);
    const showingCamera = status === "requesting" || status === "active";
    const statusMessage = status === "requesting" ? "viewfinderRequesting"
        : status === "active" ? "cameraActive"
            : status === "permissionDenied" ? "cameraPermissionDenied"
                : status === "notFound" || (status === "idle" && hasVideoInput === false) ? "cameraNotDetected"
                    : status === "unavailable" ? "unavailable"
                        : null;
    const action = status === "idle" ? "enableCamera" : status === "permissionDenied" ? "retryCameraPermission" : "retryCamera";

    return (
        <div className="h-full overflow-y-auto">
            <div className="mx-auto flex min-h-full w-full max-w-xl flex-col items-center justify-center gap-5 px-4 pt-18 pb-6 text-center">
                <Panel as="section" className="flex w-full flex-col items-center gap-4 p-4 sm:p-6">
                    <h1 className="font-display text-3xl leading-tight font-extrabold sm:text-4xl">{t("cameraSetupTitle")}</h1>
                    <p className="text-sm text-muted">{t("privacy")}</p>
                    {showingCamera && (
                        <CameraViewfinder requestId={requestId} videoRef={videoRef} onUserMedia={receive} onUserMediaError={fail} />
                    )}
                    <p role="status" className="text-sm font-semibold">{statusMessage && t(statusMessage)}</p>
                    {showingCamera ? (
                        <button type="button" className={`${buttonClass} bg-surface text-ink`} onClick={() => {
                            restoreFocus.current = true;
                            stop();
                        }}>
                            {t("backToPreparation")}
                        </button>
                    ) : (
                        <button ref={focusStart} type="button" className={`${buttonClass} bg-brand-strong text-white`} onClick={start}>
                            {t(action)}
                        </button>
                    )}
                </Panel>
                <div className="flex flex-wrap justify-center gap-4">
                    <FeedbackBadge correct size="lg" />
                    <FeedbackBadge correct={false} size="lg" />
                </div>
            </div>
        </div>
    );
}
