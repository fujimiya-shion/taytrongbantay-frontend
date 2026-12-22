// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { App } from "antd";
import { NextIntlClientProvider } from "next-intl";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import messages from "@/i18n/messages/vi";
import { ApiErrorCode, ApiException } from "@/lib/http/api-exception";
import { ApiResult } from "@/lib/http/api-result";
import { EntityMapper } from "@/lib/mapping/entity.mapper";
import { Account } from "@/sites/quiz.taytrongbantay.com/entities/account.entity";

const replace = vi.fn();
const refresh = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ replace, refresh }) }));

const signIn = vi.fn();
vi.mock("@/sites/quiz.taytrongbantay.com/ioc/client", () => ({ resolveQuizClient: () => ({ signIn }) }));

const { SignInForm } = await import("./sign-in-form");
const { useSignInStore } = await import("../stores/sign-in.store");
const { useAuthStore } = await import("@/sites/quiz.taytrongbantay.com/stores/auth.store");

const m = messages.quiz.auth;
const account = EntityMapper.toEntity(Account, { id: 1, full_name: "An", email: "an@x.vn", account_type: "youth", status: "active" });

function renderForm() {
    return render(
        <NextIntlClientProvider locale="vi" messages={messages} timeZone="Asia/Ho_Chi_Minh">
            <App>
                <SignInForm />
            </App>
        </NextIntlClientProvider>,
    );
}

function fillAndSubmit() {
    fireEvent.change(screen.getByLabelText(m.fields.email), { target: { value: " an@x.vn " } });
    fireEvent.change(screen.getByLabelText(m.fields.password), { target: { value: "secret123" } });
    fireEvent.click(screen.getByRole("button", { name: m.signIn.submit }));
}

beforeEach(() => {
    replace.mockReset();
    refresh.mockReset();
    signIn.mockReset();
    useSignInStore.getState().reset();
    window.history.replaceState(null, "", "/sign-in");
});
afterEach(cleanup);

describe("SignInForm (#14)", () => {
    it("đăng nhập thành công: gửi email đã trim + loại tài khoản, đưa tài khoản vào AuthStore, chuyển trang theo ?next=", async () => {
        window.history.replaceState(null, "", "/sign-in?next=/profile");
        signIn.mockResolvedValue(ApiResult.success(account));
        renderForm();

        fillAndSubmit();

        await waitFor(() => expect(replace).toHaveBeenCalledWith("/profile"));
        expect(signIn).toHaveBeenCalledWith({ email: "an@x.vn", password: "secret123", account_type: "youth" });
        expect(refresh).toHaveBeenCalled();
        expect(useAuthStore.getState()).toMatchObject({ status: "authenticated", account });
    });

    it("tài khoản chờ duyệt: hiện thông báo riêng, không chuyển trang", async () => {
        signIn.mockResolvedValue(
            ApiResult.failure(new ApiException({ code: ApiErrorCode.Forbidden, httpStatus: 403, fieldErrors: { status: ["pending"] } })),
        );
        renderForm();

        fillAndSubmit();

        expect(await screen.findByText(m.signIn.errors.pending)).toBeTruthy();
        expect(replace).not.toHaveBeenCalled();
    });

    it("sai email / mật khẩu: hiện thông báo sai thông tin", async () => {
        signIn.mockResolvedValue(ApiResult.failure(new ApiException({ code: ApiErrorCode.Unauthorized, httpStatus: 401 })));
        renderForm();

        fillAndSubmit();

        expect(await screen.findByText(m.signIn.errors.invalidCredentials)).toBeTruthy();
    });
});
