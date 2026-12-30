import type { CameraStatus } from "./camera-session";
import type { DetectorKind } from "./gesture-detector";

export enum PreviewGame {
    HeadTilt = "headTilt",
    FingerCount = "fingerCount",
    HandPointer = "handPointer",
}

export const PREVIEW_GAME_DETECTOR: Readonly<Record<PreviewGame, DetectorKind>> = {
    [PreviewGame.HeadTilt]: "face",
    [PreviewGame.FingerCount]: "hand",
    [PreviewGame.HandPointer]: "hand",
};

export const ANSWER_IDS = ["left", "right"] as const;
export type AnswerId = (typeof ANSWER_IDS)[number];
export const ANSWER_LABELS = { left: "answerLeft", right: "answerRight" } as const;
export const HOLD_MS = 1000;

export interface AnswerSelection<AnswerId extends string = string> {
    source: "gesture" | "pointer";
    answerId: AnswerId;
}

export type DetectionStatus = "loading" | "ready" | "failed";

export function canUseDirectInput(hasVideoInput: boolean | null, status: CameraStatus): boolean {
    return status === "notFound" || (status === "idle" && hasVideoInput === false);
}

export function canUseGestureInput(game: PreviewGame, status: CameraStatus, detectionStatus: DetectionStatus): boolean {
    return game === PreviewGame.HandPointer && status === "active" && detectionStatus === "ready";
}

export const CAMERA_STATUS_UI = {
    idle: { message: null, startAction: "enableCamera" },
    requesting: { message: "viewfinderRequesting", startAction: null },
    active: { message: "cameraActive", startAction: null },
    permissionDenied: { message: "cameraPermissionDenied", startAction: "retryCameraPermission" },
    notFound: { message: "cameraNotDetected", startAction: "retryCamera" },
    unavailable: { message: "unavailable", startAction: "retryCamera" },
} as const satisfies Record<CameraStatus, { message: string | null; startAction: string | null }>;
