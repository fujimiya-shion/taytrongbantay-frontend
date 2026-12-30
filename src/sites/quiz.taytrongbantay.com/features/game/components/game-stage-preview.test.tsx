// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import { afterEach, expect, it, vi } from "vitest";

import messages from "../../../messages/vi";
import { createGestureDetector } from "../lib/gesture-detector";
import { useCameraStore } from "../stores/camera.store";
import { GameStagePreview } from "./game-stage-preview";

globalThis.ResizeObserver ??= class {
    observe() {}
    unobserve() {}
    disconnect() {}
};

vi.mock("../lib/gesture-detector", () => ({
    createGestureDetector: vi.fn(async () => ({
        detect: vi.fn(),
        close: vi.fn(),
    })),
}));

function preview(getUserMedia: () => Promise<unknown>, hasCamera = true) {
    Object.defineProperty(navigator, "mediaDevices", {
        configurable: true,
        value: { getUserMedia, enumerateDevices: vi.fn().mockResolvedValue(hasCamera ? [{ kind: "videoinput" }] : []) },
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

async function chooseGame(label: string) {
    const dropdown = screen.getByRole("combobox", { name: "Chọn game" });
    fireEvent.mouseDown(dropdown);
    expect(dropdown.getAttribute("aria-expanded")).toBe("true");
    fireEvent.click(await screen.findByRole("option", { name: label }));
}

afterEach(() => {
    cleanup();
    Reflect.deleteProperty(navigator, "mediaDevices");
    vi.clearAllMocks();
    vi.restoreAllMocks();
});

it("uses the same answer controls for direct input on devices without a camera", async () => {
    const request = vi.fn();
    const { unmount } = preview(request, false);

    fireEvent.click(await screen.findByRole("button", { name: "Bên trái" }));
    expect(screen.getByText("Đã chọn: Bên trái")).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Bên phải" })).toBeNull();
    expect(request).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole("button", { name: "Thử lại lựa chọn" }));
    fireEvent.click(screen.getByRole("button", { name: "Bên phải" }));
    expect(screen.getByText("Đã chọn: Bên phải")).toBeTruthy();
    unmount();

    preview(request, false);
    expect(await screen.findByRole("button", { name: "Bên trái" })).toBeTruthy();
    expect(screen.queryByText("Đã chọn: Bên phải")).toBeNull();
});

it("allows direct input when a previously detected camera disappears before activation", async () => {
    const request = vi.fn().mockRejectedValue(new DOMException("Camera removed", "NotFoundError"));
    preview(request);
    await act(async () => {});
    expect(useCameraStore.getState().hasVideoInput).toBe(true);

    fireEvent.click(screen.getByRole("button", { name: "Bật camera" }));
    fireEvent.click(await screen.findByRole("button", { name: "Bên trái" }));

    expect(useCameraStore.getState()).toMatchObject({ hasVideoInput: true, status: "notFound" });
    expect(screen.getByText("Đã chọn: Bên trái")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Thử lại camera" })).toBeTruthy();
});

it("holds the mirrored pointing gesture before confirming an answer", async () => {
    const { stream } = videoStream();
    let draw: FrameRequestCallback | undefined;
    vi.spyOn(window, "requestAnimationFrame").mockImplementation((callback) => {
        draw = callback;
        return 1;
    });
    const detect = vi.fn();
    vi.mocked(createGestureDetector).mockResolvedValueOnce({ detect, close: vi.fn() });
    preview(vi.fn().mockResolvedValue(stream));
    await chooseGame("Thử giữ ngón trỏ để chọn");
    fireEvent.click(screen.getByRole("button", { name: "Bật camera" }));
    const video = await screen.findByLabelText<HTMLVideoElement>("Hình xem trước từ camera");
    await screen.findByText("Camera đang bật");
    Object.defineProperty(video, "readyState", { value: 2 });

    function frame(at: number, x: number) {
        const landmark = { x, y: .5, z: 0 };
        detect.mockReturnValue({ kind: "hand", timestampMs: at, landmarkGroups: [Array(9).fill(landmark)] });
        video.currentTime = at / 1000;
        act(() => { draw?.(at); });
    }

    frame(0, .5);
    for (const at of [100, 300, 500, 700, 900, 1099]) frame(at, .8);
    expect(screen.queryByText("Đã chọn: Bên trái")).toBeNull();
    expect(screen.getByRole<HTMLProgressElement>("progressbar").value).toBeGreaterThan(0);
    frame(1100, .8);
    expect(screen.getByText("Đã chọn: Bên trái")).toBeTruthy();
});

it.each([
    ["Nghiêng đầu", "face"],
    ["Đếm ngón tay", "hand"],
] as const)("loads only the detector for %s after permission is granted", async (game, kind) => {
    const { stream } = videoStream();
    let grant!: (value: typeof stream) => void;
    preview(vi.fn(() => new Promise<typeof stream>((resolve) => { grant = resolve; })));
    await act(async () => {});
    await chooseGame(game);
    expect(createGestureDetector).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole("button", { name: "Bật camera" }));
    expect(screen.getByRole("combobox", { name: "Chọn game" })).toHaveProperty("disabled", true);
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
    expect(screen.queryByRole("button", { name: "Bên trái" })).toBeNull();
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
    expect(screen.queryByRole("button", { name: "Bên trái" })).toBeNull();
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
