// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { App } from "antd";
import { NextIntlClientProvider } from "next-intl";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import messages from "@/i18n/messages/vi";
import { ApiException } from "@/lib/http/api-exception";
import { ApiResult } from "@/lib/http/api-result";
import { EntityMapper } from "@/lib/mapping/entity.mapper";
import { Account, AccountStatus, AccountType } from "@/sites/quiz.taytrongbantay.com/entities/account.entity";
import { QUIZ_TOKENS } from "@/sites/quiz.taytrongbantay.com/ioc/tokens";
import { useAuthStore } from "@/sites/quiz.taytrongbantay.com/stores/auth.store";

globalThis.ResizeObserver ??= class {
    observe() {}
    unobserve() {}
    disconnect() {}
};

const updateAvatarMock = vi.fn();
const removeAvatarMock = vi.fn();

vi.mock("@/sites/quiz.taytrongbantay.com/ioc/client", () => ({
    resolveQuizClient: (token: unknown) => {
        if (token === QUIZ_TOKENS.AccountRepository) return { updateAvatar: updateAvatarMock, removeAvatar: removeAvatarMock };
        throw new Error(`Unexpected token in test: ${String(token)}`);
    },
}));
vi.mock("next/navigation", () => ({ useRouter: () => ({ replace: vi.fn(), refresh: vi.fn() }) }));

const { AvatarSection } = await import("./avatar-section");
const { SiteHeader } = await import("@/sites/quiz.taytrongbantay.com/components/layout/site-header");
const { useAvatarStore } = await import("../stores/avatar.store");

const m = messages.quiz.profile.avatar;
const MB = 1024 * 1024;
const OLD_URL = "https://media.example.com/avatars/old.webp";
const NEW_URL = "https://media.example.com/avatars/new.webp";

function account(avatarUrl: string | null): Account {
    return EntityMapper.toEntity(Account, {
        id: 1,
        full_name: "Nguyễn Văn An",
        email: "an@example.com",
        account_type: AccountType.Youth,
        church_id: 1,
        church_other: null,
        birth_date: "15/08/2012",
        status: AccountStatus.Active,
        avatar_url: avatarUrl,
    });
}

function fileOf(name: string, type: string, size: number): File {
    const file = new File(["x"], name, { type });
    Object.defineProperty(file, "size", { value: size });
    return file;
}

function renderPage() {
    return render(
        <NextIntlClientProvider locale="vi" messages={messages} timeZone="Asia/Ho_Chi_Minh">
            <App>
                <SiteHeader hasSession />
                <AvatarSection />
            </App>
        </NextIntlClientProvider>,
    );
}

function pick(file: File) {
    fireEvent.change(screen.getByLabelText(m.fileInput), { target: { files: [file] } });
}

/** Ảnh đại diện trên trang hồ sơ (`alt` có tên) — header dùng ảnh trang trí (`alt=""`). */
function profileAvatar() {
    return screen.getByRole("img", { name: m.alt.replace("{name}", "Nguyễn Văn An") });
}

/** `src` của mọi ảnh đại diện đang hiện (header desktop, menu, trang hồ sơ). */
function avatarSources() {
    return Array.from(document.querySelectorAll("img")).map((img) => img.getAttribute("src"));
}

beforeEach(() => {
    updateAvatarMock.mockReset();
    removeAvatarMock.mockReset();
    URL.createObjectURL = vi.fn(() => "blob:preview");
    URL.revokeObjectURL = vi.fn();
    useAvatarStore.getState().reset();
    useAuthStore.setState({ ...useAuthStore.getInitialState(), status: "authenticated", account: account(OLD_URL) }, true);
});
afterEach(cleanup);

describe("AvatarSection (#62)", () => {
    it("AC1: chọn PNG 1 MB → xem trước, Lưu → trang hồ sơ và header cùng hiện ảnh mới", async () => {
        updateAvatarMock.mockResolvedValue(ApiResult.success(account(NEW_URL)));
        renderPage();
        expect(avatarSources()).toEqual([OLD_URL, OLD_URL]);

        const file = fileOf("me.png", "image/png", 1 * MB);
        pick(file);
        expect(screen.getByRole("img", { name: m.previewAlt }).getAttribute("src")).toBe("blob:preview");
        expect(updateAvatarMock).not.toHaveBeenCalled();

        fireEvent.click(screen.getByRole("button", { name: m.save }));

        await waitFor(() => expect(avatarSources()).toEqual([NEW_URL, NEW_URL]));
        expect(updateAvatarMock).toHaveBeenCalledWith(file);
        expect(await screen.findByText(m.uploaded)).toBeTruthy();
        expect(URL.revokeObjectURL).toHaveBeenCalledWith("blob:preview");
    });

    it.each([
        ["ảnh 5 MB", fileOf("big.jpg", "image/jpeg", 5 * MB), m.errors.size],
        ["PDF", fileOf("cv.pdf", "application/pdf", 1000), m.errors.type],
    ])("AC2: %s → báo lỗi, không tải lên, ảnh cũ giữ nguyên", (_label, file, message) => {
        renderPage();

        pick(file);

        expect(screen.getByRole("alert").textContent).toContain(message);
        expect(profileAvatar().getAttribute("src")).toBe(OLD_URL);
        expect(screen.queryByRole("button", { name: m.save })).toBeNull();
        expect(updateAvatarMock).not.toHaveBeenCalled();
    });

    it("AC2: backend từ chối (422) → báo lỗi đã dịch, ảnh cũ giữ nguyên", async () => {
        updateAvatarMock.mockResolvedValue(
            ApiResult.failure(ApiException.fromResponse(422, { message: "x", errors: { avatar: ["Unreadable image"] } })),
        );
        renderPage();

        pick(fileOf("broken.png", "image/png", 1000));
        fireEvent.click(screen.getByRole("button", { name: m.save }));

        expect((await screen.findByRole("alert")).textContent).toContain(m.errors.invalid);
        expect(profileAvatar().getAttribute("src")).toBe(OLD_URL);
        expect(useAuthStore.getState().account?.avatarUrl).toBe(OLD_URL);
    });

    it("Hủy xem trước → quay lại ảnh cũ", () => {
        renderPage();

        pick(fileOf("me.webp", "image/webp", 1000));
        fireEvent.click(screen.getByRole("button", { name: m.cancel }));

        expect(profileAvatar().getAttribute("src")).toBe(OLD_URL);
        expect(screen.getByRole("button", { name: m.change })).toBeTruthy();
    });

    it("Gỡ ảnh (xác nhận) → hiện chữ cái đầu ở trang hồ sơ và header", async () => {
        removeAvatarMock.mockResolvedValue(ApiResult.success(account(null)));
        renderPage();

        fireEvent.click(screen.getByRole("button", { name: m.remove }));
        const confirm = await screen.findByRole("tooltip");
        fireEvent.click(within(confirm).getByRole("button", { name: m.remove }));

        await waitFor(() => expect(avatarSources()).toEqual([]));
        expect(removeAvatarMock).toHaveBeenCalledTimes(1);
        expect(profileAvatar().textContent).toBe("NA");
        expect(screen.getByRole("button", { name: m.choose })).toBeTruthy();
        expect(screen.queryByRole("button", { name: m.remove })).toBeNull();
    });
});
