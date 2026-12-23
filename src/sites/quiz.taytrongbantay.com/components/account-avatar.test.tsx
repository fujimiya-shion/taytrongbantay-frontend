// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { AccountAvatar, avatarInitials } from "./account-avatar";

afterEach(cleanup);

describe("avatarInitials", () => {
    it.each([
        ["Nguyễn Văn An", "NA"],
        ["  trần   minh  ", "TM"],
        ["Ánh", "Á"],
        ["", ""],
    ])("%j → %j", (name, expected) => {
        expect(avatarInitials(name)).toBe(expected);
    });

    it("ghép chữ có dấu dạng tổ hợp (NFD) thành một ký tự", () => {
        expect(avatarInitials("Đỗ Ổn".normalize("NFD"))).toBe("ĐỔ".normalize("NFC"));
    });
});

describe("AccountAvatar", () => {
    it("có URL → hiện ảnh", () => {
        render(<AccountAvatar name="Nguyễn Văn An" url="https://media.example.com/a.webp" alt="Ảnh của An" />);
        expect(screen.getByRole("img", { name: "Ảnh của An" }).getAttribute("src")).toBe("https://media.example.com/a.webp");
    });

    it("không có URL → chữ cái đầu", () => {
        render(<AccountAvatar name="Nguyễn Văn An" url={null} alt="Ảnh của An" />);
        expect(screen.getByRole("img", { name: "Ảnh của An" }).textContent).toBe("NA");
    });

    it("ảnh tải lỗi → quay về chữ cái đầu", () => {
        const { container } = render(<AccountAvatar name="Nguyễn Văn An" url="https://media.example.com/gone.webp" />);
        fireEvent.error(container.querySelector("img")!);
        expect(container.querySelector("img")).toBeNull();
        expect(container.textContent).toBe("NA");
    });
});
