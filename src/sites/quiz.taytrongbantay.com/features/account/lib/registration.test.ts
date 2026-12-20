import { describe, expect, it } from "vitest";

import { ApiException } from "@/lib/http/api-exception";
import { AccountType } from "@/sites/quiz.taytrongbantay.com/entities/account.entity";

import { mapRegisterValidationErrors, toRegisterAccountRequest, type RegisterFormValues } from "./registration";

const BASE_VALUES: RegisterFormValues = {
    fullName: "  Nguyễn Thị Ánh  ",
    email: "  anh@example.com ",
    accountType: AccountType.Youth,
    church: { churchId: 5, churchOther: null },
    birthDate: " 15/08/2012 ",
    password: "password123",
    passwordConfirmation: "password123",
};

describe("toRegisterAccountRequest", () => {
    it("trim các trường chuỗi và gửi church_id khi chọn Hội thánh trong danh sách", () => {
        expect(toRegisterAccountRequest(BASE_VALUES)).toEqual({
            full_name: "Nguyễn Thị Ánh",
            email: "anh@example.com",
            account_type: AccountType.Youth,
            church_id: 5,
            church_other: null,
            birth_date: "15/08/2012",
            password: "password123",
            password_confirmation: "password123",
        });
    });

    it("gửi church_other và xóa church_id khi chọn Khác", () => {
        const result = toRegisterAccountRequest({
            ...BASE_VALUES,
            accountType: AccountType.Mentor,
            church: { churchId: 5, churchOther: "  Hội thánh Tân Mỹ  " },
        });

        expect(result.account_type).toBe(AccountType.Mentor);
        expect(result.church_id).toBeNull();
        expect(result.church_other).toBe("Hội thánh Tân Mỹ");
    });
});

describe("mapRegisterValidationErrors", () => {
    it("map các field snake_case từ Laravel 422 sang field camelCase của form", () => {
        const error = ApiException.fromResponse(422, {
            message: "Validation failed",
            errors: {
                full_name: ["Họ tên không hợp lệ"],
                email: ["Email is already in use"],
                birth_date: ["Ngày sinh không hợp lệ"],
                password: ["Mật khẩu quá ngắn"],
                password_confirmation: ["Mật khẩu nhập lại không khớp"],
                account_type: ["Loại tài khoản không hợp lệ"],
            },
        });

        expect(mapRegisterValidationErrors(error)).toEqual([
            { name: "fullName", errors: ["Họ tên không hợp lệ"] },
            { name: "email", errors: ["Email is already in use"] },
            { name: "accountType", errors: ["Loại tài khoản không hợp lệ"] },
            { name: "birthDate", errors: ["Ngày sinh không hợp lệ"] },
            { name: "password", errors: ["Mật khẩu quá ngắn"] },
            { name: "passwordConfirmation", errors: ["Mật khẩu nhập lại không khớp"] },
        ]);
    });

    it("gộp lỗi church_id và church_other vào cùng ô church (không trùng)", () => {
        const error = ApiException.fromResponse(422, {
            message: "Validation failed",
            errors: {
                church_id: ["Vui lòng chọn Hội thánh"],
                church_other: ["Vui lòng chọn Hội thánh"],
            },
        });

        expect(mapRegisterValidationErrors(error)).toEqual([{ name: "church", errors: ["Vui lòng chọn Hội thánh"] }]);
    });

    it("bỏ qua các field không thuộc form", () => {
        const error = ApiException.fromResponse(422, {
            message: "Validation failed",
            errors: { unknown_field: ["Something went wrong"] },
        });

        expect(mapRegisterValidationErrors(error)).toEqual([]);
    });
});
