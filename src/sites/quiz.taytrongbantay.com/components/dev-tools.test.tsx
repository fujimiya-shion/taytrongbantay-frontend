// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import { afterEach, describe, expect, it, vi } from "vitest";

import messages from "@/i18n/messages/vi";

import { DevTools } from "./dev-tools";

globalThis.ResizeObserver ??= class {
    observe() {}
    unobserve() {}
    disconnect() {}
};

const m = messages.quiz.devTools;

function renderDevTools() {
    return render(
        <NextIntlClientProvider locale="vi" messages={messages} timeZone="Asia/Ho_Chi_Minh">
            <DevTools />
        </NextIntlClientProvider>,
    );
}

afterEach(() => {
    cleanup();
    vi.unstubAllEnvs();
});

describe("DevTools", () => {
    it("không hiển thị ngoài môi trường dev", () => {
        vi.stubEnv("NODE_ENV", "production");
        renderDevTools();
        expect(screen.queryByRole("button", { name: m.trigger })).toBeNull();
    });

    it("khi dev: mở menu có link tới /_ui và các trang", async () => {
        vi.stubEnv("NODE_ENV", "development");
        renderDevTools();
        fireEvent.click(screen.getByRole("button", { name: m.trigger }));

        expect((await screen.findByText(m.links.uiKit)).closest("a")?.getAttribute("href")).toBe("/_ui");
        expect(screen.getByText(m.links.verifyExpired).closest("a")?.getAttribute("href")).toBe("/verify-email?status=expired");
    });
});
