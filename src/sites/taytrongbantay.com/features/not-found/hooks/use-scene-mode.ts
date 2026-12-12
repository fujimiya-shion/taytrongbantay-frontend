"use client";

import { useSyncExternalStore } from "react";

import { resolveSceneMode, type SceneMode, type Sky } from "../lib/scene-layout";

const REDUCED_MOTION_QUERY = "(prefers-reduced-motion: reduce)";
/** Server không biết giờ của người xem → render "day"; trình duyệt cập nhật ngay sau hydrate. */
const SERVER_SNAPSHOT = "day|0";

function subscribe(onChange: () => void): () => void {
    const timer = window.setInterval(onChange, 60_000);
    const media = window.matchMedia(REDUCED_MOTION_QUERY);
    media.addEventListener("change", onChange);
    return () => {
        window.clearInterval(timer);
        media.removeEventListener("change", onChange);
    };
}

/** Snapshot là chuỗi (so sánh bằng ===) để không re-render khi bầu trời không đổi. */
function getSnapshot(): string {
    const mode = readSceneMode();
    return `${mode.sky}|${mode.still ? 1 : 0}`;
}

export function readSceneMode(): SceneMode {
    return resolveSceneMode(window.location.search, new Date(), window.matchMedia(REDUCED_MOTION_QUERY).matches);
}

/** Bầu trời theo đồng hồ thật của người xem (đọc lại mỗi phút) + chế độ tắt chuyển động. */
export function useSceneMode(): SceneMode {
    const snapshot = useSyncExternalStore(subscribe, getSnapshot, () => SERVER_SNAPSHOT);
    const [sky, still] = snapshot.split("|");
    return { sky: sky as Sky, still: still === "1" };
}
