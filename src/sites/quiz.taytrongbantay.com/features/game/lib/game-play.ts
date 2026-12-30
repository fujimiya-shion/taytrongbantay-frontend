import type { CameraStatus } from "./camera-session";
import type { DetectorKind } from "./gesture-detector";

export enum PreviewGame {
    HeadTilt = "headTilt",
    FingerCount = "fingerCount",
}

export const PREVIEW_GAME_DETECTOR: Readonly<Record<PreviewGame, DetectorKind>> = {
    [PreviewGame.HeadTilt]: "face",
    [PreviewGame.FingerCount]: "hand",
};

export const CAMERA_STATUS_UI = {
    idle: { message: null, startAction: "enableCamera" },
    requesting: { message: "viewfinderRequesting", startAction: null },
    active: { message: "cameraActive", startAction: null },
    permissionDenied: { message: "cameraPermissionDenied", startAction: "retryCameraPermission" },
    notFound: { message: "cameraNotDetected", startAction: "retryCamera" },
    unavailable: { message: "unavailable", startAction: "retryCamera" },
} as const satisfies Record<CameraStatus, { message: string | null; startAction: string | null }>;
