import { useEffect, useRef } from "react";

import { createCameraSession } from "../lib/camera-session";
import { useCameraStore } from "../stores/camera.store";

async function detectVideoInput(devices?: MediaDevices): Promise<boolean | null> {
    if (typeof devices?.enumerateDevices !== "function" || typeof devices.getUserMedia !== "function") return false;
    const inputs = await devices.enumerateDevices().catch(() => null);
    if (!inputs) return null;
    if (inputs.some(({ kind }) => kind === "videoinput")) return true;

    const permission = await navigator.permissions?.query({ name: "camera" }).catch(() => undefined);
    return permission?.state === "denied" || permission?.state === "granted" ? null : false;
}

export function useGameCamera() {
    const videoRef = useRef<HTMLVideoElement>(null);
    const session = useRef<ReturnType<typeof createCameraSession> | null>(null);
    const { hasVideoInput, status, requestId, updateSession, updateVideoInput, reset } = useCameraStore();

    useEffect(() => {
        const controller = createCameraSession(updateSession);
        session.current = controller;
        return () => {
            session.current = null;
            controller.dispose();
            reset();
        };
    }, [reset, updateSession]);

    useEffect(() => {
        const devices = navigator.mediaDevices;
        let revision = 0;
        async function checkVideoInput() {
            const latest = ++revision;
            const detected = await detectVideoInput(devices);
            if (revision === latest) updateVideoInput(detected);
        }

        void checkVideoInput();
        devices?.addEventListener?.("devicechange", checkVideoInput);
        return () => {
            revision++;
            devices?.removeEventListener?.("devicechange", checkVideoInput);
        };
    }, [updateVideoInput]);

    return {
        videoRef,
        hasVideoInput,
        status,
        requestId,
        start: () => session.current?.start(),
        stop: () => session.current?.stop(),
        receive: (id: number, stream: MediaStream) => session.current?.receive(id, stream),
        fail: (id: number, error: string | DOMException) => session.current?.fail(id, error),
    };
}
