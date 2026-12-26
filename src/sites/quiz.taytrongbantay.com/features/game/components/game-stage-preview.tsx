"use client";

import { useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";
import { useStore } from "zustand";

import { createPointerCalibration, getPointerDirection, toCameraDisplayX, type PointerCalibrationStep } from "../lib/camera-orientation";
import { useGameCamera } from "../hooks/use-game-camera";
import { useGestureDetection } from "../hooks/use-gesture-detection";
import { createCalibration, MAX_SAMPLE_GAP_MS } from "../lib/detection-loop";
import type { GamePreviewMode } from "../../../repositories/game-preview/game-preview.repository.interface";
import { countExtendedFingers, createFingerCountStabilizer } from "../lib/finger-count";
import { getHeadRoll, getHeadTilt } from "../lib/head-tilt";
import { createHoldToSelect } from "../lib/hold-to-select";
import { gamePreviewStore, startGamePreview } from "../stores/game-preview.store";
import { canAdvance } from "../stores/play.store";
import { CameraSetup, GameRecognitionSelect, gameButton } from "./camera-setup";
import { GameModeGuide, GameModeHelp } from "./game-mode-help";
import { SoundIcon } from "../../../components/icons";
import { GameShell } from "./game-shell";
import { GameInputHint } from "./game-input-hint";

const ROUND_HINTS = {
    face: { countdown: "faceCountdown", neutral: "faceRearm", choose: "faceReady", hold: "faceHolding" },
    hand: { countdown: "handCountdown", neutral: "handRearm", choose: "handReady", hold: "handHolding" },
    fingerCount: { countdown: "fingerCountCountdown", neutral: "fingerCountRearm", choose: "fingerCountReady", hold: "fingerCountHolding" },
} as const;

export function GameStagePreview() {
    const t = useTranslations("quiz.game.preview");
    const camera = useGameCamera();
    const [mode, setMode] = useState<GamePreviewMode>("face");
    const kind = mode === "face" ? "face" : "hand";
    const fingerCount = mode === "fingerCount";
    const [tipsOpen, setTipsOpen] = useState(false);
    const [cameraSetupOpen, setCameraSetupOpen] = useState(false);
    const [awaitingNeutral, setAwaitingNeutral] = useState(true);
    const [tooManyFingers, setTooManyFingers] = useState(false);
    const [ready, setReady] = useState(false);
    const [tracking, setTracking] = useState(false);
    const [pointerStep, setPointerStep] = useState<PointerCalibrationStep>("center");
    const [mirrored, setMirrored] = useState(true);
    const [pointer, setPointer] = useState<{ x: number; y: number; aspect: number } | null>(null);
    const pointerCalibration = useRef(createPointerCalibration());
    const [failed, setFailed] = useState(false);
    const [fps, setFps] = useState<number | null>(null);
    const [progress, setProgress] = useState(0);
    const [sound, setSound] = useState(false);
    const [assignmentUnavailable, setAssignmentUnavailable] = useState(false);
    const audio = useRef<AudioContext | null>(null);
    const questionHeading = useRef<HTMLHeadingElement>(null);
    const preparationHeading = useRef<HTMLHeadingElement>(null);
    const moveFocusToPreparation = useRef(false);
    const calibrated = useRef(false);
    const calibration = useRef(createCalibration());
    const hold = useRef(createHoldToSelect({ maxGapMs: MAX_SAMPLE_GAP_MS }));
    const stabilizeFingerCount = useRef(createFingerCountStabilizer());
    const neutral = useRef(0);
    const seenNeutral = useRef(false);
    const session = useStore(gamePreviewStore);
    const { phase, question, index, total, lives, seconds, correct, selectedAnswerId, score, next, tick, select, reset } = session;

    useEffect(() => {
        if (phase === "countdown") questionHeading.current?.focus();
        if (phase === "idle" && moveFocusToPreparation.current) {
            moveFocusToPreparation.current = false;
            preparationHeading.current?.focus();
        }
    }, [phase, question, cameraSetupOpen]);

    useEffect(() => () => {
        reset();
        void audio.current?.close();
        audio.current = null;
    }, [reset]);

    useEffect(() => {
        if (phase !== "countdown" && phase !== "answering") return;
        const timer = window.setInterval(() => tick(performance.now()), 50);
        return () => window.clearInterval(timer);
    }, [phase, tick]);

    useEffect(() => {
        const context = audio.current;
        if (!sound || correct === null || context?.state !== "running") return;
        const note = context.createOscillator();
        const gain = context.createGain();
        note.frequency.value = correct ? 660 : 220;
        gain.gain.setValueAtTime(0.1, context.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, context.currentTime + 0.15);
        note.connect(gain).connect(context.destination);
        note.start();
        note.stop(context.currentTime + 0.16);
    }, [correct, sound]);

    function resetInput() {
        calibrated.current = false;
        pointerCalibration.current = createPointerCalibration();
        setPointerStep("center");
        setMirrored(true);
        setPointer(null);
        calibration.current = createCalibration();
        resetRoundInput();
        setReady(false);
        setTracking(false);
        setFps(null);
    }

    function loseTracking(timestampMs: number) {
        setTracking(false);
        setTooManyFingers(false);
        setPointer(null);
        if (!calibrated.current) calibration.current(false, timestampMs);
        hold.current.reset();
        seenNeutral.current = false;
        setAwaitingNeutral(true);
        setProgress(0);
    }

    function trackCandidate(position: number | null, timestampMs: number) {
        if (tipsOpen) return;
        const current = gamePreviewStore.getState();
        if (current.phase !== "answering" || !current.question) return;
        const candidate = position === null ? null : current.question.answers[position]?.id ?? null;
        if (candidate === null) {
            seenNeutral.current = true;
            setAwaitingNeutral(false);
        }
        if (!seenNeutral.current) return;
        const state = hold.current.update(candidate, timestampMs);
        setProgress(Math.floor(state.progress * 20) / 20);
        if (state.selectedId) {
            void select({ source: "gesture", answerId: state.selectedId }, performance.now());
        }
    }

    useGestureDetection({
        active: camera.status === "active",
        kind,
        videoRef: camera.videoRef,
        onReset() {
            if (kind === "hand" && !fingerCount && pointerStep === "ready") {
                resetRoundInput();
                setTracking(false);
                setPointer(null);
                setFps(null);
            } else {
                resetInput();
            }
        },
        onFailure() {
            setFailed(true);
            camera.stop();
        },
        onFps: setFps,
        onSample({ timestampMs, landmarkGroups, worldLandmarkGroups }) {
            const points = landmarkGroups[0];
            const video = camera.videoRef.current;
            const aspect = video?.videoHeight ? video.videoWidth / video.videoHeight : 0;
            if (fingerCount) {
                const worldPoints = worldLandmarkGroups?.[0];
                const rawCount = worldPoints?.length ? countExtendedFingers(worldPoints) : points ? countExtendedFingers(points, aspect) : null;
                const count = stabilizeFingerCount.current(rawCount, timestampMs);
                if (count === undefined) return;
                if (count === null) {
                    loseTracking(timestampMs);
                    return;
                }
                setTracking(true);
                if (!calibrated.current) {
                    if (!calibration.current(count === 0, timestampMs)) return;
                    calibrated.current = true;
                    setReady(true);
                }
                if (tipsOpen || gamePreviewStore.getState().phase !== "answering") return;
                setTooManyFingers(count === 5);
                if (count === 5) {
                    hold.current.update(null, timestampMs);
                    setProgress(0);
                } else {
                    trackCandidate(count === 0 ? null : count - 1, timestampMs);
                }
                return;
            }

            if (kind === "hand") {
                const finger = points?.[8];
                const visible = finger && aspect > 0 && Number.isFinite(finger.x) && Number.isFinite(finger.y)
                    && finger.x >= 0 && finger.x <= 1 && finger.y >= 0 && finger.y <= 1;
                const orientation = pointerCalibration.current.sample(visible ? finger.x : undefined, timestampMs);
                setPointerStep(orientation.step);
                setMirrored(orientation.mirrored);
                if (!visible) {
                    loseTracking(timestampMs);
                    return;
                }
                setTracking(true);
                const x = toCameraDisplayX(finger.x, orientation.mirrored);
                const y = finger.y;
                setPointer((previous) => previous?.aspect === aspect && Math.abs(previous.x - x) < .005
                    && Math.abs(previous.y - y) < .005 ? previous : { x, y, aspect });
                if (orientation.step === "ready") {
                    calibrated.current = true;
                    setReady(true);
                    const direction = getPointerDirection(finger.x, orientation.mirrored);
                    trackCandidate(direction === null ? null : direction === "left" ? 0 : 1, timestampMs);
                }
                return;
            }

            const position = getHeadRoll(points?.[33], points?.[263], aspect);
            if (position === undefined) {
                loseTracking(timestampMs);
                return;
            }

            setTracking(true);
            if (!calibrated.current) {
                if (!calibration.current(Math.abs(position) < .12, timestampMs)) return;
                calibrated.current = true;
                neutral.current = position;
                setReady(true);
            }

            const direction = getHeadTilt(position, neutral.current);
            trackCandidate(direction === null ? null : direction === "left" ? 0 : 1, timestampMs);
        },
    });

    function enableSound() {
        if (sound) {
            setSound(false);
            return;
        }
        if (!window.AudioContext) return;
        audio.current ??= new AudioContext();
        void audio.current.resume().then(() => setSound(true)).catch(() => setSound(false));
    }

    function resetRoundInput() {
        stabilizeFingerCount.current = createFingerCountStabilizer();
        setTooManyFingers(false);
        hold.current = createHoldToSelect({ maxGapMs: MAX_SAMPLE_GAP_MS });
        seenNeutral.current = false;
        setAwaitingNeutral(true);
        setProgress(0);
    }

    function requestCamera() {
        if (!cameraSetupOpen) moveFocusToPreparation.current = true;
        setCameraSetupOpen(true);
        resetInput();
        setFailed(false);
        camera.start();
    }

    function closeCamera() {
        resetInput();
        setFailed(false);
        setCameraSetupOpen(false);
        camera.stop();
    }

    function begin() {
        if (cameraRequired && !cameraReady) return;
        resetRoundInput();
        setAssignmentUnavailable(!startGamePreview(mode, performance.now()));
    }

    function changeMode() {
        moveFocusToPreparation.current = true;
        closeCamera();
        setAssignmentUnavailable(false);
        setTipsOpen(false);
        reset();
    }

    const cameraReady = camera.status === "active" && ready && tracking;
    const cameraPermissionDenied = camera.status === "permissionDenied";
    const cameraUnavailable = failed || camera.status === "unavailable" || camera.status === "notFound" || cameraPermissionDenied;
    const cameraRequired = camera.hasVideoInput !== false || camera.status === "requesting";
    const showCamera = cameraRequired && cameraSetupOpen;
    const waitingForCamera = cameraRequired && !cameraReady;
    const retryCameraLabel = cameraPermissionDenied ? "retryCameraPermission" : "retryCamera";
    const running = phase === "countdown" || phase === "answering" || phase === "submitting";
    const hints = ROUND_HINTS[mode];
    const countingDown = phase === "countdown";
    const showingHold = phase === "answering" && !tipsOpen && camera.status === "active" && ready && tracking && progress > 0;
    const gestureHint = countingDown ? hints.countdown
        : fingerCount && tooManyFingers ? "fingerCountTooMany"
            : awaitingNeutral ? hints.neutral : showingHold ? hints.hold : hints.choose;
    const inputHint = camera.status === "requesting" ? "viewfinderRequesting"
        : camera.status !== "active" ? (cameraRequired ? "cameraRequiredInRound" : countingDown ? "tapCountdown" : "tapReady")
            : !ready || !tracking ? "cameraPositionHint" : gestureHint;
    const answerHint = phase === "submitting" ? "answerSubmitting" : running && !tipsOpen ? inputHint : null;
    const hintTone = phase === "submitting" || camera.status === "requesting" ? "pending"
        : countingDown || (camera.status === "active" && (!tracking || !ready || awaitingNeutral)) ? "prepare" : "choose";
    const hasNext = canAdvance(session);
    const ended = question && (phase === "feedback" || phase === "expired") && !hasNext;
    const preparing = !question;
    const inputPicker = preparing && !showCamera;
    const primaryButton = "min-h-12 rounded-full border-2 border-ink bg-brand-strong px-6 font-extrabold text-white enabled:shadow-hard-sm enabled:active:translate-y-0.5 enabled:active:shadow-none disabled:opacity-60";

    return (
        <div className="h-full overflow-y-auto overscroll-y-contain pr-[max(0.75rem,env(safe-area-inset-right))] pl-[max(0.75rem,env(safe-area-inset-left))] pt-[calc(4.25rem+env(safe-area-inset-top))] pb-[calc(5rem+env(safe-area-inset-bottom))] sm:pt-[calc(5rem+env(safe-area-inset-top))]">
            <GameModeHelp mode={mode} open={tipsOpen} timed={phase === "countdown" || phase === "answering"}
                onOpen={() => { resetRoundInput(); setTipsOpen(true); }}
                onClose={() => setTipsOpen(false)}
            />
            <div className="mx-auto max-w-7xl">
                {preparing && (
                    <h1 ref={preparationHeading} tabIndex={-1} className="mb-4 text-center font-display text-3xl font-extrabold sm:text-4xl">{t(inputPicker ? "title" : "cameraSetupTitle")}</h1>
                )}
                <div className={`grid items-start gap-4 lg:gap-6 ${preparing ? "mx-auto max-w-lg" : showCamera ? "lg:min-h-[calc(100dvh-8rem)] lg:grid-cols-[minmax(0,1fr)_minmax(0,18rem)] lg:items-center xl:grid-cols-[minmax(0,1fr)_minmax(0,20rem)]" : "mx-auto max-w-3xl"}`}>
                    {question && (
                        <div className="min-w-0">
                            <GameShell question={question.prompt} seconds={seconds} score={score} correct={correct} selectedAnswerId={selectedAnswerId}
                                headingRef={questionHeading} countingDown={countingDown} showTimer={countingDown || phase === "answering"}
                                round={{ current: index + 1, total, lives }}
                                answers={question.answers}
                                answerSlots={fingerCount ? [t("slotA"), t("slotB"), t("slotC"), t("slotD")] : undefined}
                                canAnswer={phase === "answering" && !tipsOpen}
                                gestureOnly={cameraRequired}
                                answerHint={answerHint && (
                                    <GameInputHint text={t(answerHint)} tone={hintTone} progress={showingHold ? progress : undefined} />
                                )}
                                outcome={(
                                    <>
                                        {phase === "expired" && <p role="status">{t("expired")}</p>}
                                        {phase === "failed" && <p role="status">{t("failed")}</p>}
                                        {ended && <p className="font-bold" role="status">{t(lives === 0 ? "outOfLives" : "finished")}</p>}
                                    </>
                                )}
                                nextAction={
                                    hasNext ? (
                                        <button className={primaryButton} type="button" disabled={waitingForCamera} onClick={() => { resetRoundInput(); next(performance.now()); }}>
                                            {t("next")}
                                        </button>
                                    ) : !running ? (
                                        <div className="flex flex-wrap gap-2">
                                            <button className={gameButton} type="button" onClick={changeMode}>{t("changeMode")}</button>
                                            <button className={primaryButton} type="button" disabled={waitingForCamera} onClick={begin}>
                                                {t("again")}
                                            </button>
                                        </div>
                                    ) : undefined
                                }
                                onSelect={(selection) => { if (!cameraRequired) void select(selection, performance.now()); }}
                            />
                        </div>
                    )}
                    <div className="flex min-w-0 flex-col items-center gap-3">
                        {inputPicker && cameraRequired && (
                            <>
                                <GameRecognitionSelect mode={mode} onMode={(value) => { setAssignmentUnavailable(false); setMode(value); }} />
                                <button className={`${primaryButton} min-h-14 w-full`} type="button" onClick={requestCamera}>
                                    {t("enableCamera")}
                                </button>
                                <p className="text-center text-xs">{t("privacy")}</p>
                                <div className="w-full rounded-card border-2 border-ink bg-accent-soft p-3 shadow-hard-sm sm:p-4">
                                    <GameModeGuide mode={mode} />
                                </div>
                            </>
                        )}
                        {inputPicker && !cameraRequired && (
                            <>
                                <button className={`${primaryButton} min-h-14 w-full`} type="button" onClick={begin}>
                                    {t("directInput")}
                                </button>
                                <p className="text-center text-xs">{t("cameraNotDetected")}</p>
                            </>
                        )}
                        {showCamera && (
                            <CameraSetup status={camera.status} requestId={camera.requestId} onUserMedia={camera.receive} onUserMediaError={camera.fail}
                                failed={failed} ready={ready} tracking={tracking} fps={fps}
                                progress={phase === "answering" && !tipsOpen ? progress : 0} mode={mode}
                                pointerStep={pointerStep} mirrored={mirrored} pointer={pointer}
                                compact={Boolean(question)} videoRef={camera.videoRef}
                            />
                        )}
                        {preparing && showCamera && (
                            <div className="grid w-full gap-3">
                                {cameraUnavailable ? (
                                    <button className={`${primaryButton} w-full`} type="button" onClick={requestCamera}>{t(retryCameraLabel)}</button>
                                ) : (
                                    <button className={`${primaryButton} w-full`} type="button" disabled={!cameraReady} onClick={begin}>
                                        {t(cameraReady ? "start" : camera.status === "active" ? "viewfinderScanning" : "prepareCamera")}
                                    </button>
                                )}
                                <button className={`${gameButton} justify-self-center`} type="button"
                                    onClick={() => { moveFocusToPreparation.current = true; closeCamera(); }}
                                >
                                    {t("backToInput")}
                                </button>
                            </div>
                        )}
                        {!preparing && cameraRequired && (!showCamera || cameraUnavailable) && (
                            <button className={`${primaryButton} px-3 text-sm`} type="button" onClick={requestCamera}>
                                {t(showCamera ? retryCameraLabel : "enableCamera")}
                            </button>
                        )}
                        <button className="grid size-12 place-items-center rounded-full border-2 border-ink bg-surface text-xl text-ink shadow-hard-sm aria-pressed:bg-accent"
                            type="button" aria-label={t("soundControl")} title={t(sound ? "soundOn" : "soundOff")}
                            aria-pressed={sound} onClick={enableSound}
                        >
                            <SoundIcon muted={!sound} />
                        </button>
                        {inputPicker && <p className="text-center text-sm">{t("automaticShuffle")}</p>}
                        {assignmentUnavailable && <p role="status">{t("assignmentUnavailable")}</p>}
                    </div>
                </div>
            </div>
        </div>
    );
}
