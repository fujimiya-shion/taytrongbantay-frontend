// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { App } from "antd";
import { NextIntlClientProvider } from "next-intl";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import messages from "@/i18n/messages/vi";

// jsdom không có ResizeObserver (antd Select dùng khi mở danh sách).
globalThis.ResizeObserver ??= class {
    observe() {}
    unobserve() {}
    disconnect() {}
};

const push = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ push }) }));

const { RegisterForm } = await import("./register-form");

const m = messages.quiz.auth;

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

beforeEach(() => push.mockReset());
afterEach(cleanup);

describe("RegisterForm (UI đăng ký, BRD §3)", () => {
    it("hiển thị đủ 6 nhóm trường và mặc định vai trò Thiếu niên", () => {
        renderForm();
        for (const label of [m.fields.fullName, m.fields.email, m.fields.birthDate, m.fields.password, m.fields.passwordConfirmation]) {
            expect(field(label)).toBeTruthy();
        }
        expect(screen.getByRole("combobox", { name: messages.quiz.church.church.label })).toBeTruthy();
        expect((screen.getByRole("radio", { name: new RegExp(`^${m.accountType.youth}`) }) as HTMLInputElement).checked).toBe(true);
    });

    it("gửi form trống → báo lỗi từng trường, không chuyển trang", async () => {
        renderForm();
        submit();

        expect(await screen.findByText(m.validation.churchRequired)).toBeTruthy();
        for (const label of [m.fields.fullName, m.fields.email, m.fields.birthDate, m.fields.password, m.fields.passwordConfirmation]) {
            expect(screen.getByText(requiredMessage(label))).toBeTruthy();
        }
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
    });

    it("chọn 'Khác' và nhập tên Hội thánh, dữ liệu hợp lệ → sang màn Chờ duyệt", async () => {
        renderForm();
        type(m.fields.fullName, "Nguyễn Thị Ánh");
        type(m.fields.email, "anh@example.com");
        type(m.fields.birthDate, "15082012");
        type(m.fields.password, "matkhau123");
        type(m.fields.passwordConfirmation, "matkhau123");

        fireEvent.mouseDown(screen.getByRole("combobox", { name: messages.quiz.church.church.label }));
        fireEvent.click(await screen.findByText(messages.quiz.church.church.other));
        type(messages.quiz.church.other.label, "Hội thánh Tân Mỹ");

        submit();
        await waitFor(() => expect(push).toHaveBeenCalledWith("/register/pending"));
    });
});
