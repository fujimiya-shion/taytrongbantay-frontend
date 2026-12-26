// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import { afterEach, beforeEach, expect, it, vi } from "vitest";

import messages from "../../../messages/vi";
import { useGestureDetection } from "../hooks/use-gesture-detection";
import { GameStagePreview } from "./game-stage-preview";

// jsdom does not implement ResizeObserver, which Ant Design Select uses for its popup.
globalThis.ResizeObserver ??= class {
    observe() {}
    unobserve() {}
    disconnect() {}
};

vi.mock("../hooks/use-gesture-detection", () => ({ useGestureDetection: vi.fn() }));

beforeEach(() => { vi.spyOn(Math, "random").mockReturnValue(.999); });
afterEach(() => { vi.restoreAllMocks(); });

function mockCameraWithInconclusiveEnumeration(request: () => Promise<unknown>) {
    const enumerateDevices = vi.fn().mockRejectedValue(new DOMException("Enumeration failed", "NotReadableError"));
    Object.defineProperty(navigator, "mediaDevices", { configurable: true, value: { getUserMedia: request, enumerateDevices } });
}

function mockVideoStream() {
    const track = Object.assign(new EventTarget(), { stop: vi.fn() });
    const stream = {
        getTracks: () => [track],
        getVideoTracks: () => [track],
        getAudioTracks: () => [],
        removeTrack: vi.fn(),
    };
    return { track, stream };
}

it("keeps camera required when permission is denied and supports a fresh permission request", async () => {
    const request = vi.fn().mockRejectedValue(new DOMException("Denied", "NotAllowedError"));
    mockCameraWithInconclusiveEnumeration(request);
    try {
        render(<NextIntlClientProvider locale="vi" messages={{ quiz: messages }}><GameStagePreview /></NextIntlClientProvider>);
        expect(request).not.toHaveBeenCalled();
        expect(screen.getByText("Cách chơi Nghiêng đầu", { exact: true })).toBeTruthy();
        expect(screen.getByRole("button", { name: "Âm thanh", pressed: false })).toBeTruthy();
        expect(screen.queryByRole("button", { name: /chuột, cảm ứng hoặc bàn phím/i })).toBeNull();
        fireEvent.click(screen.getByRole("button", { name: "Bật camera" }));
        await act(async () => {});
        expect(screen.getByRole("status").textContent).toContain("quyền camera");
        expect(screen.queryByRole("button", { name: "Chơi không cần camera" })).toBeNull();
        fireEvent.click(screen.getByRole("button", { name: "Xin lại quyền camera" }));
        await act(async () => {});
        expect(request).toHaveBeenCalledTimes(2);
    } finally {
        cleanup();
        Reflect.deleteProperty(navigator, "mediaDevices");
    }
});

it("submits the on-screen left answer only after a stable one-second tilt", async () => {
    const { stream, track } = mockVideoStream();
    const request = vi.fn().mockResolvedValue(stream);
    mockCameraWithInconclusiveEnumeration(request);
    vi.useFakeTimers();
    try {
        render(<NextIntlClientProvider locale="vi" messages={{ quiz: messages }}><GameStagePreview /></NextIntlClientProvider>);
        fireEvent.click(screen.getByRole("button", { name: "Bật camera" }));
        await act(async () => {});
        const video = screen.getByLabelText("Hình xem trước từ camera");
        Object.defineProperties(video, { videoWidth: { value: 640 }, videoHeight: { value: 480 } });

        function frame(timestampMs: number, tilt: number) {
            const points = [];
            points[33] = { x: .35, y: .40, z: 0 };
            points[263] = { x: .65, y: .40 + tilt, z: 0 };
            vi.mocked(useGestureDetection).mock.lastCall![0].onSample({ timestampMs, kind: "face", landmarkGroups: [points] });
        }

        expect(request).toHaveBeenCalledOnce();
        expect(screen.getByRole("heading", { name: "Thiết lập camera" })).toBeTruthy();
        const start = screen.getByRole<HTMLButtonElement>("button", { name: "Đang căn chỉnh" });
        expect(start.disabled).toBe(true);
        expect(screen.queryByRole("button", { name: "4" })).toBeNull();
        act(() => { for (const at of [0, 100, 200, 300, 400]) frame(at, 0); });
        expect(screen.getByText(/Giữ đầu thẳng ở chính giữa camera tới khi câu hỏi mở/)).toBeTruthy();
        fireEvent.click(screen.getByRole("button", { name: "Bắt đầu" }));
        expect(screen.getByText(/Câu hỏi sắp mở.*chính giữa camera/)).toBeTruthy();
        expect(screen.getByLabelText("Hình xem trước từ camera")).toBe(video);
        expect(track.stop).not.toHaveBeenCalled();
        act(() => { vi.advanceTimersByTime(2100); });
        expect(screen.getByText(/Đưa đầu về giữa để sẵn sàng/)).toBeTruthy();
        act(() => { frame(2500, 0); });
        expect(screen.getByText(/Nghiêng đầu về phía đáp án/)).toBeTruthy();
        expect(screen.queryByRole("progressbar")).toBeNull();
        expect(screen.queryByRole("button", { name: "4" })).toBeNull();
        fireEvent.click(screen.getByText("4"));
        expect(screen.queryByText(/Đang chấm/)).toBeNull();
        act(() => {
            for (const at of [2600, 2780, 2950, 3130, 3310, 3490, 3599]) frame(at, .14);
        });
        expect(screen.getByText(/Đang nhận hướng nghiêng/)).toBeTruthy();
        expect(screen.getByRole("progressbar")).toBeTruthy();
        expect(screen.getByText("Điểm: 0")).toBeTruthy();
        expect(screen.queryByText("Điểm: 1")).toBeNull();
        await act(async () => {
            frame(3600, .14);
            await vi.dynamicImportSettled();
        });
        expect(screen.getByText("Điểm: 1")).toBeTruthy();
        act(() => { track.dispatchEvent(new Event("ended")); });
        const retry = screen.getByRole("button", { name: "Thử lại camera" });
        request.mockResolvedValueOnce(mockVideoStream().stream);
        fireEvent.click(retry);
        await act(async () => {});
        expect(request).toHaveBeenCalledTimes(2);
        expect(screen.getByText("Điểm: 1")).toBeTruthy();
        expect(screen.getByRole<HTMLButtonElement>("button", { name: "Câu tiếp theo" }).disabled).toBe(true);
    } finally {
        cleanup();
        vi.useRealTimers();
        Reflect.deleteProperty(navigator, "mediaDevices");
    }
});

it("shows Finger Count instructions and selects C only after a fist and one-second hold", async () => {
    const { stream } = mockVideoStream();
    const request = vi.fn().mockResolvedValue(stream);
    mockCameraWithInconclusiveEnumeration(request);
    vi.useFakeTimers();
    try {
        render(<NextIntlClientProvider locale="vi" messages={{ quiz: messages }}><GameStagePreview /></NextIntlClientProvider>);
        const recognition = screen.getByRole("combobox", { name: "Cách nhận diện" });
        fireEvent.mouseDown(recognition);
        const modes = within(screen.getByRole("listbox"));
        fireEvent.click(modes.getByRole("option", { name: /Đếm ngón tay/ }));
        expect(recognition.parentElement?.textContent).toContain("Đếm ngón tay");
        expect(screen.getByText("Câu hỏi và đáp án tự xáo trộn mỗi lượt.")).toBeTruthy();
        fireEvent.click(screen.getByRole("button", { name: "Cách chơi" }));
        // rc-component can reuse the placeholder ID of the Select in jsdom.
        const guideDialog = screen.getAllByText("Cách chơi Đếm ngón tay", { exact: true })
            .map((title) => title.closest<HTMLElement>('[role="dialog"]')).find(Boolean);
        expect(guideDialog).toBeTruthy();
        const guide = within(guideDialog!);
        expect(guide.getByText("1 ngón").parentElement?.textContent).toBe("1 ngónA");
        expect(guide.getByText("4 ngón").parentElement?.textContent).toBe("4 ngónD");
        expect(guide.getByText(/kể cả ngón cái/)).toBeTruthy();
        fireEvent.click(guide.getByRole("button", { name: "Đã hiểu" }));
        fireEvent.click(screen.getByRole("button", { name: "Bật camera" }));
        await act(async () => {});
        const video = screen.getByLabelText("Hình xem trước từ camera");
        Object.defineProperties(video, { videoWidth: { value: 640 }, videoHeight: { value: 480 } });

        function frame(timestampMs: number, count: number | null) {
            if (count === null) {
                vi.mocked(useGestureDetection).mock.lastCall![0].onSample({ timestampMs, kind: "hand", landmarkGroups: [] });
                return;
            }
            const points = Array.from({ length: 21 }, () => ({ x: .5, y: .8, z: 0 }));
            points[1] = { x: .32, y: .79, z: 0 };
            points[2] = { x: .27, y: .76, z: 0 };
            points[3] = { x: count === 5 ? .20 : .31, y: .71, z: 0 };
            points[4] = count === 5 ? { x: .13, y: .66, z: 0 } : { x: .36, y: .70, z: 0 };
            for (const [finger, base] of [5, 9, 13, 17].entries()) {
                const x = .25 + finger * .12;
                points[base] = { x, y: .7, z: 0 };
                points[base + 1] = { x, y: .6, z: 0 };
                points[base + 2] = finger < count ? { x, y: .5, z: 0 } : { x: x + .05, y: .6, z: 0 };
                points[base + 3] = finger < count ? { x, y: .4, z: 0 } : { x: x + .05, y: .7, z: 0 };
            }
            vi.mocked(useGestureDetection).mock.lastCall![0].onSample({ timestampMs, kind: "hand", landmarkGroups: [points] });
        }

        act(() => { for (const at of [0, 100, 200, 300, 400, 500]) frame(at, 0); });
        fireEvent.click(screen.getByRole("button", { name: "Bắt đầu" }));
        act(() => { vi.advanceTimersByTime(2100); });
        expect(screen.getByText("C. 7")).toBeTruthy();
        expect(screen.getByText(/Nắm tay một lần để sẵn sàng/)).toBeTruthy();
        act(() => {
            for (const at of [2500, 2700, 2900, 3100, 3300, 3500]) frame(at, 3);
        });
        expect(screen.getByText("Điểm: 0")).toBeTruthy();
        act(() => {
            frame(3510, 0);
            frame(3590, 0);
            frame(3610, 5);
            frame(3690, 5);
        });
        expect(screen.getByText(/Bạn đang giơ 5 ngón/)).toBeTruthy();
        expect(screen.queryByRole("progressbar")).toBeNull();
        act(() => {
            for (const at of [3700, 3780, 3950, 4130, 4230]) frame(at, 3);
            frame(4280, null);
            for (const at of [4340, 4510, 4690, 4779]) frame(at, 3);
        });
        expect(screen.getByText("Điểm: 0")).toBeTruthy();
        expect(screen.getByText(/Đang đếm ngón tay/)).toBeTruthy();
        await act(async () => {
            frame(4780, 3);
            await vi.dynamicImportSettled();
        });
        expect(screen.getByText("Điểm: 1")).toBeTruthy();
        fireEvent.click(screen.getByRole("button", { name: "Câu tiếp theo" }));
        act(() => { vi.advanceTimersByTime(2100); });
        act(() => { for (const at of [4900, 5100, 5300, 5500, 5700, 5900]) frame(at, 3); });
        expect(screen.getByText("Điểm: 1")).toBeTruthy();
        expect(screen.queryByText("Bạn chọn: C. 7")).toBeNull();
        expect(screen.queryByRole("button", { name: "A. 1" })).toBeNull();
        fireEvent.click(screen.getByText("A. 1"));
        expect(screen.queryByText("Bạn chọn: A. 1")).toBeNull();
    } finally {
        cleanup();
        vi.useRealTimers();
        Reflect.deleteProperty(navigator, "mediaDevices");
    }
});

it.each([[.76, "4"], [.24, "5"]])("selects the answer on the mirrored preview side for source x=%s", async (sourceX, answer) => {
    const { stream } = mockVideoStream();
    const request = vi.fn().mockResolvedValue(stream);
    mockCameraWithInconclusiveEnumeration(request);
    vi.useFakeTimers();
    try {
        render(<NextIntlClientProvider locale="vi" messages={{ quiz: messages }}><GameStagePreview /></NextIntlClientProvider>);
        fireEvent.mouseDown(screen.getByRole("combobox", { name: "Cách nhận diện" }));
        fireEvent.click(within(screen.getByRole("listbox")).getByRole("option", { name: /Vị trí ngón trỏ/ }));
        fireEvent.click(screen.getByRole("button", { name: "Bật camera" }));
        await act(async () => {});
        const video = screen.getByLabelText("Hình xem trước từ camera");
        Object.defineProperties(video, { videoWidth: { value: 640 }, videoHeight: { value: 480 } });

        function runFrames(x: number, timestamps: number[]) {
            const points: { x: number; y: number; z: number }[] = [];
            points[8] = { x, y: .5, z: 0 };
            act(() => {
                for (const timestampMs of timestamps) {
                    vi.mocked(useGestureDetection).mock.lastCall![0].onSample({ timestampMs, kind: "hand", landmarkGroups: [points] });
                }
            });
        }

        runFrames(.5, [0, 100, 200, 350]);
        expect(screen.getByRole("button", { name: "Bắt đầu" })).toHaveProperty("disabled", false);
        expect(video.style.transform).toBe("scaleX(-1)");
        fireEvent.click(screen.getByRole("button", { name: "Bắt đầu" }));
        act(() => { vi.advanceTimersByTime(2100); });
        expect(screen.getByText(/Đưa ngón trỏ về giữa để sẵn sàng/)).toBeTruthy();
        runFrames(.5, [3300]);
        expect(screen.getByText(/Đưa ngón trỏ về phía đáp án/)).toBeTruthy();
        runFrames(sourceX, [3400, 3600, 3800, 4000, 4200]);
        expect(screen.getByText(/Đang nhận vị trí ngón trỏ/)).toBeTruthy();
        runFrames(sourceX, [4400]);
        await act(async () => { await vi.dynamicImportSettled(); });
        expect(video.style.transform).toBe("scaleX(-1)");
        expect(screen.getByText(`Bạn chọn: ${answer}`)).toBeTruthy();
    } finally {
        cleanup();
        vi.useRealTimers();
        Reflect.deleteProperty(navigator, "mediaDevices");
    }
});

it("stops a webcam stream granted after leaving camera setup", async () => {
    const { track, stream } = mockVideoStream();
    let grant!: (value: typeof stream) => void;
    const request = vi.fn(() => new Promise<typeof stream>((resolve) => { grant = resolve; }));
    mockCameraWithInconclusiveEnumeration(request);
    try {
        render(<NextIntlClientProvider locale="vi" messages={{ quiz: messages }}><GameStagePreview /></NextIntlClientProvider>);
        fireEvent.click(screen.getByRole("button", { name: "Bật camera" }));
        fireEvent.click(screen.getByRole("button", { name: "Quay lại" }));
        await act(async () => { grant(stream); });
        expect(request).toHaveBeenCalledOnce();
        expect(track.stop).toHaveBeenCalledOnce();
        expect(screen.queryByLabelText("Hình xem trước từ camera")).toBeNull();
        expect(screen.getByRole("button", { name: "Bật camera" })).toBeTruthy();
    } finally {
        cleanup();
        Reflect.deleteProperty(navigator, "mediaDevices");
    }
});

it.each([
    ["mediaDevices is unavailable", () => undefined],
    ["enumerateDevices is unavailable", (request: ReturnType<typeof vi.fn>) => ({ getUserMedia: request })],
    ["getUserMedia is unavailable", () => ({ enumerateDevices: vi.fn().mockResolvedValue([{ kind: "videoinput" }]) })],
    ["the browser detects no camera", (request: ReturnType<typeof vi.fn>) => ({
        getUserMedia: request,
        enumerateDevices: vi.fn().mockResolvedValue([{ kind: "audioinput" }]),
    })],
] as const)("allows direct input when %s", async (_case, mockMediaDevices) => {
    const request = vi.fn();
    Object.defineProperty(navigator, "mediaDevices", { configurable: true, value: mockMediaDevices(request) });
    vi.useFakeTimers();
    try {
        render(<NextIntlClientProvider locale="vi" messages={{ quiz: messages }}><GameStagePreview /></NextIntlClientProvider>);
        await act(async () => {});
        const direct = screen.getByRole("button", { name: /chuột, cảm ứng hoặc bàn phím/i });
        expect(screen.queryByRole("button", { name: "Bật camera" })).toBeNull();
        fireEvent.click(direct);
        await act(async () => { vi.advanceTimersByTime(2100); });
        fireEvent.click(screen.getByRole("button", { name: "4" }));
        await act(async () => { await vi.dynamicImportSettled(); });
        expect(screen.getByText("Điểm: 1")).toBeTruthy();
        expect(request).not.toHaveBeenCalled();
    } finally {
        cleanup();
        vi.useRealTimers();
        Reflect.deleteProperty(navigator, "mediaDevices");
    }
});

it("offers direct play after a camera request confirms no device exists", async () => {
    const request = vi.fn().mockRejectedValue(new DOMException("No device", "NotFoundError"));
    mockCameraWithInconclusiveEnumeration(request);
    try {
        render(<NextIntlClientProvider locale="vi" messages={{ quiz: messages }}><GameStagePreview /></NextIntlClientProvider>);
        fireEvent.click(screen.getByRole("button", { name: "Bật camera" }));
        await act(async () => {});
        expect(screen.getByRole("button", { name: /chuột, cảm ứng hoặc bàn phím/i })).toBeTruthy();
        expect(screen.queryByRole("button", { name: "Bật camera" })).toBeNull();
    } finally {
        cleanup();
        Reflect.deleteProperty(navigator, "mediaDevices");
    }
});

it("keeps the camera requirement when a previously detected camera becomes unavailable", async () => {
    const request = vi.fn().mockRejectedValue(new DOMException("Disconnected", "NotFoundError"));
    const enumerateDevices = vi.fn().mockResolvedValue([{ kind: "videoinput" }]);
    Object.defineProperty(navigator, "mediaDevices", { configurable: true, value: { getUserMedia: request, enumerateDevices } });
    try {
        render(<NextIntlClientProvider locale="vi" messages={{ quiz: messages }}><GameStagePreview /></NextIntlClientProvider>);
        await act(async () => {});
        fireEvent.click(screen.getByRole("button", { name: "Bật camera" }));
        await act(async () => {});
        expect(screen.getByRole("button", { name: "Thử lại camera" })).toBeTruthy();
        expect(screen.queryByRole("button", { name: /chuột, cảm ứng hoặc bàn phím/i })).toBeNull();
    } finally {
        cleanup();
        Reflect.deleteProperty(navigator, "mediaDevices");
    }
});
