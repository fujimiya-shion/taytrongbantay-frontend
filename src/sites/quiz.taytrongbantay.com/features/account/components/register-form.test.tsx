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

// jsdom không có ResizeObserver (antd Select dùng khi mở danh sách).
globalThis.ResizeObserver ??= class {
    observe() {}
    unobserve() {}
    disconnect() {}
};

const push = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ push }) }));

const registerMock = vi.fn();
const churchRepo = new MockChurchRepository(0);

vi.mock("@/sites/quiz.taytrongbantay.com/ioc/client", () => ({
    resolveQuizClient: (token: unknown) => {
        if (token === QUIZ_TOKENS.RegistrationRepository) return { register: registerMock };
        if (token === QUIZ_TOKENS.ChurchRepository) return churchRepo;
        throw new Error(`Unexpected token in test: ${String(token)}`);
    },
}));

const { RegisterForm } = await import("./register-form");
const { useRegisterStore } = await import("../stores/register.store");

const m = messages.quiz.auth;

const PENDING_ACCOUNT = EntityMapper.toEntity(Account, {
    id: 1,
    full_name: "Nguyễn Thị Ánh",
    email: "anh@example.com",
    account_type: AccountType.Youth,
    church_id: null,
    church_other: "Hội thánh Tân Mỹ",
    birth_date: "15/08/2012",
    status: AccountStatus.Pending,
});

function renderForm() {
    return render(
        <NextIntlClientProvider locale="vi" messages={messages} timeZone="Asia/Ho_Chi_Minh">
            <App>
                <RegisterForm />
            </App>
        </NextIntlClientProvider>,
    );
}

const field = (label: string) => screen.getByLabelText(label) as HTMLInputElement;
const type = (label: string, value: string) => fireEvent.change(field(label), { target: { value } });
/** Câu "Vui lòng nhập {field}" của một trường (field viết thường như trong `useAccountRules`). */
const requiredMessage = (label: string) => m.validation.required.replace("{field}", label.toLowerCase());
const submit = () => fireEvent.click(screen.getByRole("button", { name: m.register.submit }));

async function fillValidFormWithOtherChurch() {
    type(m.fields.fullName, "Nguyễn Thị Ánh");
    type(m.fields.email, "anh@example.com");
    type(m.fields.birthDate, "15082012");
    type(m.fields.password, "matkhau123");
    type(m.fields.passwordConfirmation, "matkhau123");

    fireEvent.mouseDown(screen.getByRole("combobox", { name: messages.quiz.church.church.label }));
    fireEvent.click(await screen.findByText(messages.quiz.church.church.other));
    type(messages.quiz.church.other.label, "Hội thánh Tân Mỹ");
}

beforeEach(() => {
    push.mockReset();
    registerMock.mockReset();
    useRegisterStore.getState().reset();
});
afterEach(cleanup);

describe("RegisterForm (#12 — đăng ký tài khoản, BRD §3)", () => {
    it("hiển thị đủ 6 nhóm trường và mặc định vai trò Thiếu niên", () => {
        renderForm();
        for (const label of [m.fields.fullName, m.fields.email, m.fields.birthDate, m.fields.password, m.fields.passwordConfirmation]) {
            expect(field(label)).toBeTruthy();
        }
        expect(screen.getByRole("combobox", { name: messages.quiz.church.church.label })).toBeTruthy();
        expect((screen.getByRole("radio", { name: new RegExp(`^${m.accountType.youth}`) }) as HTMLInputElement).checked).toBe(true);
    });

    it("gửi form trống → báo lỗi từng trường, không gọi API và không chuyển trang", async () => {
        renderForm();
        submit();

        expect(await screen.findByText(m.validation.churchRequired)).toBeTruthy();
        for (const label of [m.fields.fullName, m.fields.email, m.fields.birthDate, m.fields.password, m.fields.passwordConfirmation]) {
            expect(screen.getByText(requiredMessage(label))).toBeTruthy();
        }
        expect(registerMock).not.toHaveBeenCalled();
        expect(push).not.toHaveBeenCalled();
    });

    it("báo lỗi họ tên có số, mật khẩu ngắn, nhập lại không khớp, ngày sinh tương lai", async () => {
        renderForm();
        type(m.fields.fullName, "An 123");
        type(m.fields.password, "1234567");
        type(m.fields.passwordConfirmation, "7654321");
        type(m.fields.birthDate, "01019999");
        submit();

        expect(await screen.findByText(m.validation.fullNameChars)).toBeTruthy();
        expect(screen.getByText(m.validation.passwordMin)).toBeTruthy();
        expect(screen.getByText(m.validation.passwordMismatch)).toBeTruthy();
        expect(screen.getByText(m.validation.birthDateFuture)).toBeTruthy();
        expect(field(m.fields.birthDate).value).toBe("01/01/9999");
        expect(registerMock).not.toHaveBeenCalled();
    });

    it("đăng ký ACHD với Hội thánh 'Khác' → gọi POST /auth/register đúng payload và sang màn Chờ duyệt", async () => {
        registerMock.mockResolvedValue(ApiResult.success(PENDING_ACCOUNT));
        renderForm();

        fireEvent.click(screen.getByRole("radio", { name: new RegExp(`^${m.accountType.mentor}`) }));
        await fillValidFormWithOtherChurch();

        submit();
        await waitFor(() => expect(push).toHaveBeenCalledWith("/register/pending"));
        expect(registerMock).toHaveBeenCalledWith({
            full_name: "Nguyễn Thị Ánh",
            email: "anh@example.com",
            account_type: AccountType.Mentor,
            church_id: null,
            church_other: "Hội thánh Tân Mỹ",
            birth_date: "15/08/2012",
            password: "matkhau123",
            password_confirmation: "matkhau123",
        });
    });

    it("lỗi 422 từ backend → gắn lỗi vào đúng ô (email, church) và không chuyển trang", async () => {
        registerMock.mockResolvedValue(
            ApiResult.failure(
                ApiException.fromResponse(422, {
                    message: "Validation failed",
                    errors: {
                        email: ["Email is already in use"],
                        church_other: ["Tên Hội thánh không hợp lệ"],
                    },
                }),
            ),
        );
        renderForm();
        await fillValidFormWithOtherChurch();

        submit();
        expect(await screen.findByText("Email is already in use")).toBeTruthy();
        expect(screen.getByText("Tên Hội thánh không hợp lệ")).toBeTruthy();
        expect(screen.queryByRole("alert")).toBeNull();
        expect(push).not.toHaveBeenCalled();
    });

    it("lỗi máy chủ / mạng → hiển thị Alert lỗi i18n và không chuyển trang", async () => {
        registerMock.mockResolvedValue(
            ApiResult.failure(new ApiException({ code: ApiErrorCode.Server, httpStatus: 500 })),
        );
        renderForm();
        await fillValidFormWithOtherChurch();

        submit();
        const alert = await screen.findByRole("alert");
        expect(alert.textContent).toContain(messages.errors.SERVER_ERROR);
        expect(push).not.toHaveBeenCalled();
    });
});
