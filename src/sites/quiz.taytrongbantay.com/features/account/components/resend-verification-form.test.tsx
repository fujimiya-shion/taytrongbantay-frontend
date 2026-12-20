// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { App } from "antd";
import { NextIntlClientProvider } from "next-intl";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import messages from "@/i18n/messages/vi";
import { ApiErrorCode, ApiException } from "@/lib/http/api-exception";
import { ApiResult } from "@/lib/http/api-result";

const resend = vi.fn();
vi.mock("@/sites/quiz.taytrongbantay.com/ioc/client", () => ({ resolveQuizClient: () => ({ resend }) }));

const { ResendVerificationForm } = await import("./resend-verification-form");
const { useResendVerificationStore } = await import("../stores/resend-verification.store");

const m = messages.quiz.auth;

function renderForm() {
    return render(
        <NextIntlClientProvider locale="vi" messages={messages} timeZone="Asia/Ho_Chi_Minh">
            <App>
                <ResendVerificationForm accountType="mentor" />
            </App>
        </NextIntlClientProvider>,
    );
}

function submit(email: string) {
    fireEvent.change(screen.getByLabelText(m.verifyEmail.resendTitle), { target: { value: email } });
    fireEvent.click(screen.getByRole("button", { name: m.verifyEmail.resend }));
}

beforeEach(() => {
    resend.mockReset();
    useResendVerificationStore.getState().reset();
});
afterEach(cleanup);

describe("ResendVerificationForm (#13)", () => {
    it("AC: bấm gửi lại → gọi API với email + loại tài khoản chọn sẵn từ link, hiện thông báo đã gửi", async () => {
        resend.mockResolvedValue(ApiResult.success(undefined));
        renderForm();

        submit(" an@x.vn ");

        expect(await screen.findByText(m.verifyEmail.resendSent)).toBeTruthy();
        expect(resend).toHaveBeenCalledWith({ email: "an@x.vn", account_type: "mentor" });
    });

    it("gửi quá nhiều lần (429) → thông báo đợi", async () => {
        resend.mockResolvedValue(ApiResult.failure(new ApiException({ code: ApiErrorCode.TooManyRequests, httpStatus: 429 })));
        renderForm();

        submit("an@x.vn");

        expect(await screen.findByText(m.verifyEmail.resendTooMany)).toBeTruthy();
    });

    it("email sai định dạng → không gọi API", async () => {
        renderForm();

        submit("khong-phai-email");

        await waitFor(() => expect(screen.getByText(m.validation.email)).toBeTruthy());
        expect(resend).not.toHaveBeenCalled();
    });
});
