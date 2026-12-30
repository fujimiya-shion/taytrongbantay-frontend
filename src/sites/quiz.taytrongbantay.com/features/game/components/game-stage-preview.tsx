"use client";

import { useTranslations } from "next-intl";
import { useCallback, useEffect, useRef, useState } from "react";

import { FeedbackBadge } from "@/sites/quiz.taytrongbantay.com/components/feedback-badge";
import { Panel } from "@/sites/quiz.taytrongbantay.com/components/panel";
import { SelectField } from "@/sites/quiz.taytrongbantay.com/components/select-field";

import { useGameCamera } from "../hooks/use-game-camera";
import { useGestureDetection } from "../hooks/use-gesture-detection";
import { getPointerDirection, toCameraDisplayX } from "../lib/camera-orientation";
import {
    ANSWER_IDS,
    ANSWER_LABELS,
    CAMERA_STATUS_UI,
    HOLD_MS,
    PREVIEW_GAME_DETECTOR,
    PreviewGame,
    canUseDirectInput,
    canUseGestureInput,
} from "../lib/game-play";
import type { DetectionSample } from "../lib/gesture-detector";
import { useAnswerSelectionStore } from "../stores/answer-selection.store";
import { useDetectionStore } from "../stores/detection.store";
import { CameraViewfinder } from "./camera-viewfinder";

const buttonClass = "min-h-11 rounded-full border-2 border-ink px-4 font-bold shadow-hard-sm active:translate-y-0.5 active:shadow-none";

/** Màn thử camera bên trong layout game của route phát triển. */
export function GameStagePreview() {
    const t = useTranslations("quiz.game.preview");
    const { status, requestId, videoRef, hasVideoInput, start, stop, receive, fail } = useGameCamera();
    const [game, setGame] = useState<PreviewGame>(PreviewGame.HeadTilt);
    const kind = PREVIEW_GAME_DETECTOR[game];
    const { status: detectionStatus, loadMs, fps, visible } = useDetectionStore();
    const { progress, selection, trackCandidate, selectAnswer, resetGesture, reset: resetSelection } = useAnswerSelectionStore();
    const directInput = canUseDirectInput(hasVideoInput, status);
    const gestureInput = canUseGestureInput(game, status, detectionStatus);

    function handleGestureSample({ landmarkGroups, timestampMs }: DetectionSample) {
        if (!gestureInput || selection) return;
        const finger = landmarkGroups[0]?.[8];
        if (!finger || !(finger.x >= 0 && finger.x <= 1 && finger.y >= 0 && finger.y <= 1)) {
            resetGesture();
            return;
        }
        trackCandidate(getPointerDirection(toCameraDisplayX(finger.x)), timestampMs);
    }

    useGestureDetection({ active: status === "active", kind, videoRef, onSample: handleGestureSample, onReset: resetGesture });
    useEffect(() => resetSelection, [resetSelection]);
    const restoreFocus = useRef(false);
    const focusStart = useCallback((button: HTMLButtonElement | null) => {
        if (button && restoreFocus.current) {
            restoreFocus.current = false;
            button.focus();
        }
    }, []);
    const { message, startAction } = CAMERA_STATUS_UI[status];
    const showingCamera = startAction === null;

    return (
        <div className="h-full overflow-y-auto">
            <div className="mx-auto flex min-h-full w-full max-w-xl flex-col items-center justify-center gap-5 px-4 pt-18 pb-6 text-center">
                <Panel as="section" className="flex w-full flex-col items-center gap-4 p-4 sm:p-6">
                    <h1 className="font-display text-3xl leading-tight font-extrabold sm:text-4xl">{t("cameraSetupTitle")}</h1>
                    <p className="text-sm text-muted">{t("privacy")}</p>
                    <SelectField<PreviewGame>
                        label={t("selectGame")}
                        value={game}
                        disabled={showingCamera}
                        virtual={false}
                        options={[
                            { value: PreviewGame.HeadTilt, label: t("headTiltGame") },
                            { value: PreviewGame.FingerCount, label: t("fingerCountGame") },
                            { value: PreviewGame.HandPointer, label: t("handPointerDemo") },
                        ]}
                        onChange={(nextGame) => {
                            resetSelection();
                            setGame(nextGame);
                        }}
                    />
                    {showingCamera && (
                        <CameraViewfinder requestId={requestId} videoRef={videoRef} onUserMedia={receive} onUserMediaError={fail} />
                    )}
                    {message && !directInput && <p role="status" className="text-sm font-semibold">{t(message)}</p>}
                    {status === "active" && (
                        <div className="grid gap-1 text-sm">
                            <p role="status" className="font-semibold">{t(detectionStatus === "ready"
                                ? visible ? "recognitionVisible" : kind === "face" ? "showFace" : "showHand"
                                : detectionStatus === "failed" ? "recognitionFailed" : "recognitionLoading")}
                            </p>
                            <p className="text-muted tabular-nums">
                                {loadMs !== null && t("modelLoadTime", { ms: loadMs })}
                                {loadMs !== null && fps !== null && " · "}
                                {fps !== null && t("recognitionFps", { fps })}
                            </p>
                            {detectionStatus === "failed" && (
                                <button type="button" className={`${buttonClass} bg-brand-strong text-white`} onClick={() => {
                                    resetSelection();
                                    start();
                                }}>
                                    {t("retryRecognition")}
                                </button>
                            )}
                        </div>
                    )}
                    {(gestureInput || directInput) && (
                        <div className="grid w-full gap-3">
                            {selection ? (
                                <>
                                    <p role="status" className="font-bold">{t("answerSelected", { answer: t(ANSWER_LABELS[selection.answerId]) })}</p>
                                    <button type="button" className={`${buttonClass} bg-surface text-ink`} onClick={resetSelection}>{t("retrySelection")}</button>
                                </>
                            ) : (
                                <>
                                    <p className="text-sm text-muted">{directInput ? t("directInputHint") : t("holdHint", { seconds: HOLD_MS / 1000 })}</p>
                                    <div className="grid grid-cols-2 gap-3">
                                        {ANSWER_IDS.map((answerId) => directInput ? (
                                            <button key={answerId} type="button" className={`${buttonClass} bg-surface text-ink`}
                                                onClick={() => selectAnswer({ source: "pointer", answerId })}
                                            >{t(ANSWER_LABELS[answerId])}</button>
                                        ) : (
                                            <span key={answerId} className="rounded-card border-2 border-ink bg-surface p-2 font-bold">{t(ANSWER_LABELS[answerId])}</span>
                                        ))}
                                    </div>
                                    {gestureInput && <progress aria-label={t("holdProgress")} className="w-full accent-brand-strong" value={progress} max={100} />}
                                </>
                            )}
                        </div>
                    )}
                    {showingCamera && (
                        <button type="button" className={`${buttonClass} bg-surface text-ink`} onClick={() => {
                            restoreFocus.current = true;
                            resetSelection();
                            stop();
                        }}>
                            {t("backToPreparation")}
                        </button>
                    )}
                    {startAction && (!directInput || status === "notFound") && (
                        <button ref={focusStart} type="button" className={`${buttonClass} bg-brand-strong text-white`} onClick={() => {
                            resetSelection();
                            start();
                        }}>
                            {t(startAction)}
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
