import { useTranslations } from "next-intl";
import { useCallback, type RefObject } from "react";
import Webcam from "react-webcam";

import { CAMERA_MIRRORED } from "../lib/camera-orientation";
import { CAMERA_VIDEO_CONSTRAINTS } from "../lib/camera-session";

interface CameraViewfinderProps {
    requestId: number;
    videoRef: RefObject<HTMLVideoElement | null>;
    onUserMedia(id: number, stream: MediaStream): void;
    onUserMediaError(id: number, error: string | DOMException): void;
}

export function CameraViewfinder({ requestId, videoRef, onUserMedia, onUserMediaError }: CameraViewfinderProps) {
    const t = useTranslations("quiz.game.preview");
    const attachVideo = useCallback((webcam: Webcam | null) => {
        videoRef.current = webcam?.video ?? null;
    }, [videoRef]);

    return (
        <div className="aspect-video w-full overflow-hidden rounded-card border-2 border-ink bg-secondary">
            <Webcam
                key={requestId}
                ref={attachVideo}
                aria-label={t("cameraPreview")}
                audio={false}
                mirrored={CAMERA_MIRRORED}
                videoConstraints={CAMERA_VIDEO_CONSTRAINTS}
                className="h-full w-full object-contain"
                onUserMedia={(stream) => onUserMedia(requestId, stream)}
                onUserMediaError={(error) => onUserMediaError(requestId, error)}
            />
        </div>
    );
}
