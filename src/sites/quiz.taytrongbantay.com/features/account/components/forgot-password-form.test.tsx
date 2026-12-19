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

const forgotPasswordMock = vi.fn();

vi.mock("@/sites/quiz.taytrongbantay.com/ioc/client", () => ({
    resolveQuizClient: (token: unknown) => {
        if (token === QUIZ_TOKENS.PasswordResetRepository) return { forgotPassword: forgotPasswordMock };
        throw new Error(`Unexpected token in test: ${String(token)}`);
    },
}));

const { ForgotPasswordForm } = await import("./forgot-password-form");
const { useForgotPasswordStore } = await import("../stores/forgot-password.store");

const m = messages.quiz.auth;

function renderForm() {
    return render(
        <NextIntlClientProvider locale="vi" messages={messages} timeZone="Asia/Ho_Chi_Minh">
            <App>
                <ForgotPasswordForm />
            </App>
        </NextIntlClientProvider>,
    );
}

beforeEach(() => {
    forgotPasswordMock.mockReset();
    useForgotPasswordStore.getState().reset();
});
afterEach(cleanup);

describe("ForgotPasswordForm (#15)", () => {
    it("gửi email hợp lệ → gọi POST /auth/forgot-password và hiện màn Đã gửi email", async () => {
        forgotPasswordMock.mockResolvedValue(ApiResult.success(undefined));
        renderForm();

        fireEvent.change(screen.getByLabelText(m.fields.email), { target: { value: "  anh@example.com  " } });
        fireEvent.click(screen.getByRole("button", { name: m.forgotPassword.submit }));

        expect(await screen.findByText(m.forgotPassword.sentTitle)).toBeTruthy();
        expect(forgotPasswordMock).toHaveBeenCalledWith({
            email: "anh@example.com",
            account_type: AccountType.Youth,
        });
    });

    it("lỗi 422 ở email → gắn lỗi vào ô email, không hiện Alert chung", async () => {
        forgotPasswordMock.mockResolvedValue(
            ApiResult.failure(ApiException.fromResponse(422, { errors: { email: ["Email không hợp lệ"] } })),
        );
        renderForm();

        fireEvent.change(screen.getByLabelText(m.fields.email), { target: { value: "anh@example.com" } });
        fireEvent.click(screen.getByRole("button", { name: m.forgotPassword.submit }));

        expect(await screen.findByText("Email không hợp lệ")).toBeTruthy();
        expect(screen.queryByRole("alert")).toBeNull();
    });

    it("lỗi 429 (throttle) → hiện Alert i18n", async () => {
        forgotPasswordMock.mockResolvedValue(
            ApiResult.failure(new ApiException({ code: ApiErrorCode.TooManyRequests, httpStatus: 429 })),
        );
        renderForm();

        fireEvent.change(screen.getByLabelText(m.fields.email), { target: { value: "anh@example.com" } });
        fireEvent.click(screen.getByRole("button", { name: m.forgotPassword.submit }));

        const alert = await screen.findByRole("alert");
        expect(alert.textContent).toContain(messages.errors.TOO_MANY_REQUESTS);
    });
});
