// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import messages from "@/i18n/messages/vi";

const router = { back: vi.fn(), push: vi.fn() };
vi.mock("next/navigation", () => ({ useRouter: () => router }));
vi.mock("../lib/fonts", () => ({ lambFontVariables: "" }));
vi.mock("../lib/tock", () => ({ tock: vi.fn() }));
vi.mock("../assets/lamb-run.png", () => ({ default: { src: "/lamb-run.png" } }));
vi.mock("../assets/lamb-stand.png", () => ({ default: { src: "/lamb-stand.png" } }));

const { LostLambPage } = await import("./lost-lamb-page");

const lines = messages.taytrongbantay.notFound.lamb;

function renderPage() {
    return render(
        <NextIntlClientProvider locale="vi" messages={messages} timeZone="Asia/Ho_Chi_Minh">
            <LostLambPage />
        </NextIntlClientProvider>,
    );
}

beforeEach(() => {
    // prefers-reduced-motion: chú chiên đứng sẵn tại chỗ, không chạy animation requestAnimationFrame.
    vi.stubGlobal("matchMedia", (query: string) => ({
        matches: true,
        media: query,
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
    }));
    Object.defineProperty(SVGElement.prototype, "getComputedTextLength", { configurable: true, value: () => 120 });
});

afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
});

describe("LostLambPage", () => {
    it("hiển thị nội dung 404 kèm dòng ngôn ngữ phụ được đánh dấu lang", () => {
        const { container } = renderPage();

        expect(screen.getByRole("heading", { level: 1 }).textContent).toContain("Trang này đi lạc rồi");
        expect(screen.getByText("This page wandered off").getAttribute("lang")).toBe(messages.taytrongbantay.notFound.altLang);
        expect(screen.getByText(messages.taytrongbantay.notFound.verse.text)).toBeTruthy();
        expect(screen.getByRole("link").getAttribute("href")).toBe("/");
        expect(container.querySelector("[data-sky]")?.getAttribute("data-still")).toBe("true");
    });

    it("chú chiên nói câu đầu, chạm vào thì nói câu tiếp theo", async () => {
        renderPage();
        const lamb = screen.getByRole("button", { name: messages.taytrongbantay.notFound.scene.lamb });

        await waitFor(() => expect(screen.getByText(lines.lost.main)).toBeTruthy());
        expect(screen.getByText(lines.lost.alt)).toBeTruthy();

        fireEvent.click(lamb);
        expect(screen.getByText(lines.home.main)).toBeTruthy();

        fireEvent.keyDown(lamb, { key: "Enter" });
        expect(screen.getByText(lines.found.main)).toBeTruthy();
    });

    it("nút quay lại dùng lịch sử trình duyệt", () => {
        window.history.pushState({}, "", "/somewhere");
        renderPage();

        fireEvent.click(screen.getByRole("button", { name: /Quay lại/ }));
        expect(router.back).toHaveBeenCalledOnce();
        expect(router.push).not.toHaveBeenCalled();
    });
});
