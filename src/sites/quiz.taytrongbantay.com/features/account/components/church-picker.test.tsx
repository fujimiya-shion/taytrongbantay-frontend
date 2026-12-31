// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import { afterEach, describe, expect, it, vi } from "vitest";

import messages from "@/i18n/messages/vi";
import { ApiErrorCode, ApiException } from "@/lib/http/api-exception";
import { ApiResult } from "@/lib/http/api-result";
import { MockChurchRepository } from "@/sites/quiz.taytrongbantay.com/repositories/church/mock-church.repository";

import type { ChurchSelection } from "../lib/church-selection";

// jsdom không có ResizeObserver (antd Select dùng khi mở danh sách).
globalThis.ResizeObserver ??= class {
    observe() {}
    unobserve() {}
    disconnect() {}
};

const repository = new MockChurchRepository(0);
vi.mock("@/sites/quiz.taytrongbantay.com/ioc/client", () => ({ resolveQuizClient: () => repository }));

const { ChurchPicker } = await import("./church-picker");

const m = messages.quiz.church;
const networkError = () => ApiResult.failure(new ApiException({ code: ApiErrorCode.Network }));

function renderPicker(value?: ChurchSelection) {
    const onChange = vi.fn();
    render(
        <NextIntlClientProvider locale="vi" messages={messages} timeZone="Asia/Ho_Chi_Minh">
            <ChurchPicker value={value} onChange={onChange} />
        </NextIntlClientProvider>,
    );
    return onChange;
}

const churchBox = () => screen.getByRole("combobox", { name: m.church.label });

afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
});

describe("ChurchPicker (#17, US-03.03)", () => {
    it("AC1: gõ tên không dấu → gợi ý Hội thánh khớp, chọn thì trả churchId", async () => {
        const onChange = renderPicker();
        fireEvent.mouseDown(churchBox());
        await screen.findByText("Hội thánh Mẫu An Phú");
        fireEvent.change(churchBox(), { target: { value: "da lat" } });

        await waitFor(() => expect(screen.queryByText("Hội thánh Mẫu An Phú")).toBeNull());
        fireEvent.click(screen.getByText("Hội thánh Mẫu Đà Lạt"));

        expect(onChange).toHaveBeenCalledWith({ churchId: 8, churchOther: null });
    });

    it("AC2: chọn tỉnh → chỉ gợi ý Hội thánh trong tỉnh", async () => {
        renderPicker();
        fireEvent.mouseDown(screen.getByRole("combobox", { name: m.province.label }));
        fireEvent.click(await screen.findByText("Đồng Nai"));
        fireEvent.mouseDown(churchBox());

        expect(await screen.findByText("Hội thánh Mẫu Biên Hòa")).toBeTruthy();
        await waitFor(() => expect(screen.queryByText("Hội thánh Mẫu An Phú")).toBeNull());
    });

    it("không có kết quả → báo không tìm thấy và vẫn chọn được 'Khác'", async () => {
        const onChange = renderPicker();
        fireEvent.mouseDown(churchBox());
        await screen.findByText("Hội thánh Mẫu An Phú"); // danh sách mở xong rồi mới gõ
        fireEvent.change(churchBox(), { target: { value: "khong co" } });

        expect(await screen.findByText(m.church.notFound)).toBeTruthy();
        fireEvent.click(screen.getByText(m.church.other));
        expect(onChange).toHaveBeenCalledWith({ churchId: null, churchOther: "" });
    });

    it("chọn xong → xoá từ khoá cũ, lần mở sau hiện lại đủ gợi ý", async () => {
        const search = vi.spyOn(repository, "search");
        renderPicker();
        fireEvent.mouseDown(churchBox());
        await screen.findByText("Hội thánh Mẫu An Phú"); // danh sách mở xong rồi mới gõ
        fireEvent.change(churchBox(), { target: { value: "khong co" } });
        await screen.findByText(m.church.notFound);
        fireEvent.click(screen.getByText(m.church.other));

        await waitFor(() => expect(search).toHaveBeenLastCalledWith({ query: "", province: null }));
    });

    it("Hội thánh đang chọn không khớp bộ lọc → ô vẫn hiện tên, danh sách chỉ có kết quả khớp", async () => {
        renderPicker({ churchId: 1, churchOther: null });
        await screen.findByText("Hội thánh Mẫu An Phú");
        fireEvent.mouseDown(screen.getByRole("combobox", { name: m.province.label }));
        await screen.findAllByText("Đồng Nai");
        fireEvent.click(document.querySelector('.ant-select-item-option[title="Đồng Nai"]')!);
        fireEvent.mouseDown(churchBox());
        await screen.findByText("Hội thánh Mẫu Biên Hòa");

        const inList = [...document.querySelectorAll(".ant-select-item-option")].map((option) => option.textContent);
        expect(inList.some((text) => text?.includes("An Phú"))).toBe(false);
        expect(screen.getByText("Hội thánh Mẫu An Phú")).toBeTruthy();
    });

    it("đang ở chế độ 'Khác' → nhập tên tự do", () => {
        const onChange = renderPicker({ churchId: null, churchOther: "" });
        fireEvent.change(screen.getByLabelText(m.other.label), { target: { value: "Hội thánh Tân Mỹ" } });
        expect(onChange).toHaveBeenCalledWith({ churchId: null, churchOther: "Hội thánh Tân Mỹ" });
    });

    it("Hội thánh có sẵn trong hồ sơ → hiện tên; không còn trong danh bạ → để trống, không hiện số id", async () => {
        renderPicker({ churchId: 4, churchOther: null });
        expect(await screen.findByText("Hội thánh Mẫu Biên Hòa")).toBeTruthy();
        cleanup();

        renderPicker({ churchId: 999, churchOther: null });
        expect(await screen.findByText(m.church.placeholder)).toBeTruthy();
        expect(screen.queryByText("999")).toBeNull();
    });

    it("lỗi mạng → báo lỗi, bấm Thử lại thì nạp được", async () => {
        vi.spyOn(repository, "search").mockResolvedValueOnce(networkError());
        renderPicker();

        expect((await screen.findByRole("alert")).textContent).toContain(messages.errors.NETWORK_ERROR);
        fireEvent.click(screen.getByRole("button", { name: m.retry }));

        await waitFor(() => expect(screen.queryByRole("alert")).toBeNull());
    });
});
