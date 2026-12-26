import { useEffect, useRef, useState } from "react";

import { createCameraSession, type CameraStatus } from "../lib/camera-session";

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
    const [hasVideoInput, setHasVideoInput] = useState<boolean | null>(null);
    const session = useRef<ReturnType<typeof createCameraSession> | null>(null);
    const [{ status, requestId }, setCamera] = useState<{ status: CameraStatus; requestId: number }>({ status: "idle", requestId: 0 });

    useEffect(() => {
        const controller = createCameraSession((next, id) => {
            setCamera({ status: next, requestId: id });
            if (next === "active" || next === "permissionDenied") setHasVideoInput(true);
            if (next === "notFound") setHasVideoInput((current) => current === true);
        });
        session.current = controller;
        return () => {
            session.current = null;
            controller.dispose();
        };
    }, []);

    useEffect(() => {
        const devices = navigator.mediaDevices;
        let revision = 0;
        async function checkVideoInput() {
            const latest = ++revision;
            const detected = await detectVideoInput(devices);
            if (revision === latest) setHasVideoInput((current) => current === true ? true : detected ?? current);
        }

        void checkVideoInput();
        devices?.addEventListener?.("devicechange", checkVideoInput);
        return () => {
            revision++;
            devices?.removeEventListener?.("devicechange", checkVideoInput);
        };
    }, []);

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
