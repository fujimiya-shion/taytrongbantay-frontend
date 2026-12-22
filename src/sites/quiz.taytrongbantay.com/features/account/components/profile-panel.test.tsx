// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { App } from "antd";
import { NextIntlClientProvider } from "next-intl";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import messages from "@/i18n/messages/vi";
import { ApiErrorCode, ApiException } from "@/lib/http/api-exception";
import { ApiResult } from "@/lib/http/api-result";
import { EntityMapper } from "@/lib/mapping/entity.mapper";
import { Account, AccountStatus, AccountType } from "@/sites/quiz.taytrongbantay.com/entities/account.entity";
import { QUIZ_TOKENS } from "@/sites/quiz.taytrongbantay.com/ioc/tokens";
import { MockChurchRepository } from "@/sites/quiz.taytrongbantay.com/repositories/church/mock-church.repository";
import { useAuthStore } from "@/sites/quiz.taytrongbantay.com/stores/auth.store";

globalThis.ResizeObserver ??= class {
    observe() {}
    unobserve() {}
    disconnect() {}
};

const meMock = vi.fn();
const updateProfileMock = vi.fn();
const changePasswordMock = vi.fn();
const churchRepo = new MockChurchRepository(0);

vi.mock("@/sites/quiz.taytrongbantay.com/ioc/client", () => ({
    resolveQuizClient: (token: unknown) => {
        if (token === QUIZ_TOKENS.AccountRepository) {
            return { me: meMock, updateProfile: updateProfileMock, changePassword: changePasswordMock };
        }
        if (token === QUIZ_TOKENS.ChurchRepository) return churchRepo;
        throw new Error(`Unexpected token in test: ${String(token)}`);
    },
}));

const { ProfilePanel } = await import("./profile-panel");
const { useProfileStore } = await import("../stores/profile.store");
const { useChangePasswordStore } = await import("../stores/change-password.store");

const mProfile = messages.quiz.profile;
const mAuth = messages.quiz.auth;

const ACCOUNT = EntityMapper.toEntity(Account, {
    id: 1,
    full_name: "Nguyễn Văn An",
    email: "an@example.com",
    account_type: AccountType.Youth,
    church_id: 1,
    church_other: null,
    birth_date: "15/08/2012",
    status: AccountStatus.Active,
});

function renderPanel() {
    return render(
        <NextIntlClientProvider locale="vi" messages={messages} timeZone="Asia/Ho_Chi_Minh">
            <App>
                <ProfilePanel />
            </App>
        </NextIntlClientProvider>,
    );
}

beforeEach(() => {
    meMock.mockReset();
    updateProfileMock.mockReset();
    changePasswordMock.mockReset();
    useProfileStore.getState().reset();
    useChangePasswordStore.getState().reset();
    useAuthStore.setState(useAuthStore.getInitialState(), true);
});
afterEach(cleanup);

describe("ProfilePanel (#16)", () => {
    it("chưa đăng nhập (401) → hiện thông báo và nút đăng nhập kèm ?next=/profile", async () => {
        meMock.mockResolvedValue(ApiResult.failure(new ApiException({ code: ApiErrorCode.Unauthorized, httpStatus: 401 })));
        renderPanel();

        expect(await screen.findByText(mProfile.unauthorizedTitle)).toBeTruthy();
        expect(screen.getByRole("link", { name: mProfile.signIn }).getAttribute("href")).toBe("/sign-in?next=/profile");
    });

    it("tải hồ sơ, sửa thông tin và lưu thành công → gọi PUT /profile và quay lại chế độ xem", async () => {
        const updatedAccount = EntityMapper.toEntity(Account, {
            id: 1,
            full_name: "Nguyễn Văn Bình",
            email: "an@example.com",
            account_type: AccountType.Youth,
            church_id: 1,
            church_other: null,
            birth_date: "20/05/2011",
            status: AccountStatus.Active,
        });
        meMock.mockResolvedValue(ApiResult.success(ACCOUNT));
        updateProfileMock.mockResolvedValue(ApiResult.success(updatedAccount));
        renderPanel();

        expect(await screen.findByText("Nguyễn Văn An")).toBeTruthy();

        fireEvent.click(screen.getByRole("button", { name: mProfile.info.edit }));
        fireEvent.change(screen.getByLabelText(mAuth.fields.fullName), { target: { value: "Nguyễn Văn Bình" } });
        fireEvent.change(screen.getByLabelText(mAuth.fields.birthDate), { target: { value: "20052011" } });
        fireEvent.click(screen.getByRole("button", { name: mProfile.info.save }));

        await waitFor(() => expect(screen.getByText("Nguyễn Văn Bình")).toBeTruthy());
        expect(updateProfileMock).toHaveBeenCalledWith({
            full_name: "Nguyễn Văn Bình",
            church_id: 1,
            church_other: null,
            birth_date: "20/05/2011",
        });
    });

    it("đổi mật khẩu: gửi PUT /auth/change-password và hiển thị lỗi 422 ở ô mật khẩu hiện tại khi nhập sai", async () => {
        meMock.mockResolvedValue(ApiResult.success(ACCOUNT));
        changePasswordMock.mockResolvedValue(
            ApiResult.failure(
                ApiException.fromResponse(422, {
                    message: "The current password is incorrect",
                    errors: { current_password: ["The current password is incorrect"] },
                }),
            ),
        );
        renderPanel();

        expect(await screen.findByText("Nguyễn Văn An")).toBeTruthy();

        fireEvent.change(screen.getByLabelText(mAuth.fields.currentPassword), { target: { value: "wrongpass" } });
        fireEvent.change(screen.getByLabelText(mAuth.fields.newPassword), { target: { value: "matkhaumoi123" } });
        fireEvent.change(screen.getByLabelText(mAuth.fields.passwordConfirmation), { target: { value: "matkhaumoi123" } });
        fireEvent.click(screen.getByRole("button", { name: mProfile.password.submit }));

        expect(await screen.findByText("The current password is incorrect")).toBeTruthy();
        expect(changePasswordMock).toHaveBeenCalledWith({
            current_password: "wrongpass",
            password: "matkhaumoi123",
            password_confirmation: "matkhaumoi123",
        });
    });

    it("đổi mật khẩu thành công → xóa trống các ô mật khẩu", async () => {
        meMock.mockResolvedValue(ApiResult.success(ACCOUNT));
        changePasswordMock.mockResolvedValue(ApiResult.success(undefined));
        renderPanel();

        expect(await screen.findByText("Nguyễn Văn An")).toBeTruthy();

        const currentInput = screen.getByLabelText(mAuth.fields.currentPassword) as HTMLInputElement;
        const newInput = screen.getByLabelText(mAuth.fields.newPassword) as HTMLInputElement;
        const confirmInput = screen.getByLabelText(mAuth.fields.passwordConfirmation) as HTMLInputElement;

        fireEvent.change(currentInput, { target: { value: "matkhaucu123" } });
        fireEvent.change(newInput, { target: { value: "matkhaumoi123" } });
        fireEvent.change(confirmInput, { target: { value: "matkhaumoi123" } });
        fireEvent.click(screen.getByRole("button", { name: mProfile.password.submit }));

        await waitFor(() => expect(changePasswordMock).toHaveBeenCalledTimes(1));
        await waitFor(() => expect((screen.getByLabelText(mAuth.fields.currentPassword) as HTMLInputElement).value).toBe(""));
        expect((screen.getByLabelText(mAuth.fields.newPassword) as HTMLInputElement).value).toBe("");
        expect((screen.getByLabelText(mAuth.fields.passwordConfirmation) as HTMLInputElement).value).toBe("");
    });
});
