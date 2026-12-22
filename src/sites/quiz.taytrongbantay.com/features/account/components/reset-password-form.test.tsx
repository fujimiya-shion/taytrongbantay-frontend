// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { App } from "antd";
import { NextIntlClientProvider } from "next-intl";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import messages from "@/i18n/messages/vi";
import { ApiErrorCode, ApiException } from "@/lib/http/api-exception";
import { ApiResult } from "@/lib/http/api-result";
import { AccountType } from "@/sites/quiz.taytrongbantay.com/entities/account.entity";
import { QUIZ_TOKENS } from "@/sites/quiz.taytrongbantay.com/ioc/tokens";

import type { ResetPasswordParams } from "../lib/password-reset";

const resetPasswordMock = vi.fn();

vi.mock("@/sites/quiz.taytrongbantay.com/ioc/client", () => ({
    resolveQuizClient: (token: unknown) => {
        if (token === QUIZ_TOKENS.PasswordResetRepository) return { resetPassword: resetPasswordMock };
        throw new Error(`Unexpected token in test: ${String(token)}`);
    },
}));

const { ResetPasswordForm } = await import("./reset-password-form");
const { useResetPasswordStore } = await import("../stores/reset-password.store");

const m = messages.quiz.auth;

const VALID_PARAMS: ResetPasswordParams = {
    token: "reset-token-123",
    email: "anh@example.com",
    accountType: AccountType.Mentor,
};

function renderForm(params: ResetPasswordParams | null = VALID_PARAMS) {
    return render(
        <NextIntlClientProvider locale="vi" messages={messages} timeZone="Asia/Ho_Chi_Minh">
            <App>
                <ResetPasswordForm params={params} />
            </App>
        </NextIntlClientProvider>,
    );
}

beforeEach(() => {
    resetPasswordMock.mockReset();
    useResetPasswordStore.getState().reset();
});
afterEach(cleanup);

describe("ResetPasswordForm (#15)", () => {
    it("thiếu tham số trên URL → hiện màn liên kết không hợp lệ và nút yêu cầu liên kết mới", () => {
        renderForm(null);

        expect(screen.getByText(m.resetPassword.invalidLinkTitle)).toBeTruthy();
        expect(screen.getByRole("link", { name: m.resetPassword.requestNewLink }).getAttribute("href")).toBe("/forgot-password");
    });

    it("nhập mật khẩu mới hợp lệ → gọi POST /auth/reset-password và hiện màn Đã đổi mật khẩu", async () => {
        resetPasswordMock.mockResolvedValue(ApiResult.success(undefined));
        renderForm();

        fireEvent.change(screen.getByLabelText(m.fields.newPassword), { target: { value: "matkhaumoi123" } });
        fireEvent.change(screen.getByLabelText(m.fields.passwordConfirmation), { target: { value: "matkhaumoi123" } });
        fireEvent.click(screen.getByRole("button", { name: m.resetPassword.submit }));

        expect(await screen.findByText(m.resetPassword.doneTitle)).toBeTruthy();
        expect(resetPasswordMock).toHaveBeenCalledWith({
            token: "reset-token-123",
            email: "anh@example.com",
            account_type: AccountType.Mentor,
            password: "matkhaumoi123",
            password_confirmation: "matkhaumoi123",
        });
    });

    it("backend báo token sai/hết hạn (422 errors.token) → chuyển sang màn liên kết không hợp lệ", async () => {
        resetPasswordMock.mockResolvedValue(
            ApiResult.failure(
                ApiException.fromResponse(422, {
                    message: "The password reset link is invalid or has expired",
                    errors: { token: ["The password reset link is invalid or has expired"] },
                }),
            ),
        );
        renderForm();

        fireEvent.change(screen.getByLabelText(m.fields.newPassword), { target: { value: "matkhaumoi123" } });
        fireEvent.change(screen.getByLabelText(m.fields.passwordConfirmation), { target: { value: "matkhaumoi123" } });
        fireEvent.click(screen.getByRole("button", { name: m.resetPassword.submit }));

        expect(await screen.findByText(m.resetPassword.invalidLinkTitle)).toBeTruthy();
    });

    it("lỗi máy chủ → hiển thị Alert lỗi i18n để người dùng thử lại", async () => {
        resetPasswordMock.mockResolvedValue(
            ApiResult.failure(new ApiException({ code: ApiErrorCode.Server, httpStatus: 500 })),
        );
        renderForm();

        fireEvent.change(screen.getByLabelText(m.fields.newPassword), { target: { value: "matkhaumoi123" } });
        fireEvent.change(screen.getByLabelText(m.fields.passwordConfirmation), { target: { value: "matkhaumoi123" } });
        fireEvent.click(screen.getByRole("button", { name: m.resetPassword.submit }));

        const alert = await screen.findByRole("alert");
        expect(alert.textContent).toContain(messages.errors.SERVER_ERROR);
    });
});
