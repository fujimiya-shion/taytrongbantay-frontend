import { describe, expect, it } from "vitest";

import { ApiException } from "@/lib/http/api-exception";

import {
    mapChangePasswordValidationErrors,
    mapProfileValidationErrors,
    toUpdateProfileRequest,
    type UpdateProfileFormValues,
} from "./profile";

const BASE_VALUES: UpdateProfileFormValues = {
    email: "an@example.com",
    fullName: "  Nguyễn Văn An  ",
    church: { churchId: 2, churchOther: null },
    birthDate: " 15/08/2012 ",
};

describe("toUpdateProfileRequest", () => {
    it("trim chuỗi và gửi church_id khi chọn Hội thánh trong danh sách", () => {
        expect(toUpdateProfileRequest(BASE_VALUES)).toEqual({
            full_name: "Nguyễn Văn An",
            church_id: 2,
            church_other: null,
            birth_date: "15/08/2012",
        });
    });

    it("gửi church_other và xóa church_id khi chọn Khác", () => {
        expect(
            toUpdateProfileRequest({
                ...BASE_VALUES,
                church: { churchId: 2, churchOther: "  Hội thánh Tân Mỹ  " },
            }),
        ).toEqual({
            full_name: "Nguyễn Văn An",
            church_id: null,
            church_other: "Hội thánh Tân Mỹ",
            birth_date: "15/08/2012",
        });
    });
});

describe("mapProfileValidationErrors / mapChangePasswordValidationErrors", () => {
    it("map lỗi 422 của PUT /profile và gộp church_id + church_other", () => {
        const error = ApiException.fromResponse(422, {
            errors: {
                full_name: ["Họ tên quá ngắn"],
                church_id: ["Vui lòng chọn Hội thánh"],
                church_other: ["Vui lòng chọn Hội thánh"],
                birth_date: ["Ngày sinh không hợp lệ"],
            },
        });

        expect(mapProfileValidationErrors(error)).toEqual([
            { name: "fullName", errors: ["Họ tên quá ngắn"] },
            { name: "church", errors: ["Vui lòng chọn Hội thánh"] },
            { name: "birthDate", errors: ["Ngày sinh không hợp lệ"] },
        ]);
    });

    it("map lỗi 422 của PUT /auth/change-password gồm current_password", () => {
        const error = ApiException.fromResponse(422, {
            errors: {
                current_password: ["The current password is incorrect"],
                password: ["Mật khẩu tối thiểu 8 ký tự"],
            },
        });

        expect(mapChangePasswordValidationErrors(error)).toEqual([
            { name: "currentPassword", errors: ["The current password is incorrect"] },
            { name: "password", errors: ["Mật khẩu tối thiểu 8 ký tự"] },
        ]);
    });
});
