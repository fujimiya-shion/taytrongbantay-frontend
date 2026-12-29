// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import { afterEach, expect, it, vi } from "vitest";

import messages from "../../../messages/vi";
import { createGestureDetector } from "../lib/gesture-detector";
import { useCameraStore } from "../stores/camera.store";
import { GameStagePreview } from "./game-stage-preview";

vi.mock("../lib/gesture-detector", () => ({
    createGestureDetector: vi.fn(async () => ({
        detect: vi.fn(),
        close: vi.fn(),
    })),
}));

function preview(getUserMedia: () => Promise<unknown>) {
    Object.defineProperty(navigator, "mediaDevices", {
        configurable: true,
        value: { getUserMedia, enumerateDevices: vi.fn().mockResolvedValue([{ kind: "videoinput" }]) },
    });
    return render(
        <NextIntlClientProvider locale="vi" messages={{ quiz: messages }}>
            <GameStagePreview />
        </NextIntlClientProvider>,
    );
}

function videoStream() {
    const track = Object.assign(new EventTarget(), { stop: vi.fn() });
    return {
        track,
        stream: { getTracks: () => [track], getVideoTracks: () => [track], getAudioTracks: () => [], removeTrack: vi.fn() },
    };
}

afterEach(() => {
    cleanup();
    Reflect.deleteProperty(navigator, "mediaDevices");
    vi.clearAllMocks();
});

it.each([
    ["headTilt", "face"],
    ["fingerCount", "hand"],
] as const)("loads only the detector for %s after permission is granted", async (game, kind) => {
    const { stream } = videoStream();
    let grant!: (value: typeof stream) => void;
    preview(vi.fn(() => new Promise<typeof stream>((resolve) => { grant = resolve; })));
    await act(async () => {});
    fireEvent.change(screen.getByRole("combobox", { name: "Chọn game" }), { target: { value: game } });
    expect(createGestureDetector).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole("button", { name: "Bật camera" }));
    expect(createGestureDetector).not.toHaveBeenCalled();
    await act(async () => { grant(stream); });

    expect(createGestureDetector).toHaveBeenCalledExactlyOnceWith(kind);
});

it("explains camera use before requesting permission and lets the user retry after denial", async () => {
    const { stream } = videoStream();
    const request = vi.fn()
        .mockRejectedValueOnce(new DOMException("Denied", "NotAllowedError"))
        .mockResolvedValueOnce(stream);
    preview(request);
    await act(async () => {});

    expect(screen.getByText(/hình ảnh chỉ được xử lý trên máy bạn/i)).toBeTruthy();
    expect(request).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Bật camera" }));
    expect(await screen.findByText(/chưa có quyền camera/i)).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Xin lại quyền camera" }));

    expect(await screen.findByText("Camera đang bật")).toBeTruthy();
    expect(request).toHaveBeenCalledTimes(2);
    expect(screen.getByLabelText("Hình xem trước từ camera")).toBeTruthy();
});

it("stops a stream granted after the user leaves camera setup", async () => {
    const { track, stream } = videoStream();
    let grant!: (value: typeof stream) => void;
    const request = vi.fn(() => new Promise<typeof stream>((resolve) => { grant = resolve; }));
    preview(request);
    await act(async () => {});

    fireEvent.click(screen.getByRole("button", { name: "Bật camera" }));
    fireEvent.click(screen.getByRole("button", { name: "Quay lại" }));
    await act(async () => { grant(stream); });

    expect(track.stop).toHaveBeenCalledOnce();
    expect(screen.queryByLabelText("Hình xem trước từ camera")).toBeNull();
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "Bật camera" }));
});

it("stops the active stream and offers retry when its track ends", async () => {
    const { track, stream } = videoStream();
    preview(vi.fn().mockResolvedValue(stream));
    await act(async () => {});

    fireEvent.click(screen.getByRole("button", { name: "Bật camera" }));
    expect(await screen.findByText("Camera đang bật")).toBeTruthy();
    act(() => { track.dispatchEvent(new Event("ended")); });

    expect(screen.getByRole("button", { name: "Thử lại camera" })).toBeTruthy();
    expect(screen.queryByLabelText("Hình xem trước từ camera")).toBeNull();
    expect(track.stop).toHaveBeenCalledOnce();
});

it("stops the active stream when leaving the preview route", async () => {
    const { track, stream } = videoStream();
    const { unmount } = preview(vi.fn().mockResolvedValue(stream));
    await act(async () => {});

    fireEvent.click(screen.getByRole("button", { name: "Bật camera" }));
    expect(await screen.findByText("Camera đang bật")).toBeTruthy();
    unmount();

    expect(track.stop).toHaveBeenCalledOnce();
    expect(useCameraStore.getState()).toMatchObject({ status: "idle", requestId: 0, hasVideoInput: null });

    const nextRequest = vi.fn();
    preview(nextRequest);
    await act(async () => {});
    expect(screen.getByRole("button", { name: "Bật camera" })).toBeTruthy();
    expect(nextRequest).not.toHaveBeenCalled();
});
