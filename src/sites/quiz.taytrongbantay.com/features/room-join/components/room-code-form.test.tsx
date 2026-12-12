// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { App } from "antd";
import { NextIntlClientProvider } from "next-intl";
import { afterEach, describe, expect, it } from "vitest";

import messages from "@/i18n/messages/vi";

import { RoomCodeForm } from "./room-code-form";

const m = messages.quiz.home.join;

function renderForm() {
    render(
        <NextIntlClientProvider locale="vi" messages={messages} timeZone="Asia/Ho_Chi_Minh">
            <App>
                <RoomCodeForm />
            </App>
        </NextIntlClientProvider>,
    );
    return screen.getByLabelText(m.label) as HTMLInputElement;
}

afterEach(cleanup);

describe("RoomCodeForm", () => {
    it("tự viết hoa và bỏ ký tự lạ khi gõ", () => {
        const input = renderForm();
        fireEvent.change(input, { target: { value: "ab 12-cd" } });
        expect(input.value).toBe("AB12CD");
    });

    it("báo lỗi khi trống hoặc chưa đủ 6 ký tự", async () => {
        const input = renderForm();
        fireEvent.click(screen.getByRole("button", { name: m.submit }));
        expect(await screen.findByText(m.required)).toBeTruthy();

        fireEvent.change(input, { target: { value: "ab1" } });
        expect(await screen.findByText(m.invalid)).toBeTruthy();
    });

    it("mã hợp lệ → thông báo tính năng đang hoàn thiện (luồng vào phòng thuộc #34)", async () => {
        const input = renderForm();
        fireEvent.change(input, { target: { value: "ab12cd" } });
        fireEvent.click(screen.getByRole("button", { name: m.submit }));
        expect(await screen.findByText(messages.quiz.states.comingSoon)).toBeTruthy();
    });
});
