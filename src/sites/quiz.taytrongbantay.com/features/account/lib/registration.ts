import type { ApiException } from "@/lib/http/api-exception";
import type { RegisterAccountRequest } from "@/sites/quiz.taytrongbantay.com/dtos/register-account.request";
import type { AccountType } from "@/sites/quiz.taytrongbantay.com/entities/account.entity";

import type { ChurchSelection } from "./church-selection";

export interface RegisterFormValues {
    fullName: string;
    email: string;
    accountType: AccountType;
    church: ChurchSelection;
    birthDate: string;
    password: string;
    passwordConfirmation: string;
}

export interface RegisterFieldError {
    name: keyof RegisterFormValues;
    errors: string[];
}

/** Field backend → field của `RegisterForm`. Cả `church_id` và `church_other` đều gắn vào ô `church`. */
const BACKEND_FIELD_MAP: Record<string, keyof RegisterFormValues> = {
    full_name: "fullName",
    email: "email",
    account_type: "accountType",
    church_id: "church",
    church_other: "church",
    birth_date: "birthDate",
    password: "password",
    password_confirmation: "passwordConfirmation",
};

/** Chuyển dữ liệu form sang payload `POST /auth/register` khớp `RegisterAccountRequest` của backend. */
export function toRegisterAccountRequest(values: RegisterFormValues): RegisterAccountRequest {
    const isOtherChurch = values.church.churchOther !== null;

    return {
        full_name: values.fullName.trim(),
        email: values.email.trim(),
        account_type: values.accountType,
        church_id: isOtherChurch ? null : values.church.churchId,
        church_other: isOtherChurch ? values.church.churchOther!.trim() : null,
        birth_date: values.birthDate.trim(),
        password: values.password,
        password_confirmation: values.passwordConfirmation,
    };
}

/**
 * Chuyển `fieldErrors` (422 từ Laravel FormRequest) sang danh sách truyền vào `form.setFields`.
 * Gộp lỗi `church_id` và `church_other` vào cùng ô `church`, loại bỏ trùng lặp.
 */
export function mapRegisterValidationErrors(error: ApiException): RegisterFieldError[] {
    const grouped = new Map<keyof RegisterFormValues, string[]>();

    for (const [backendField, formField] of Object.entries(BACKEND_FIELD_MAP)) {
        const message = error.firstFieldError(backendField);
        if (!message) continue;
        const list = grouped.get(formField) ?? [];
        if (!list.includes(message)) list.push(message);
        grouped.set(formField, list);
    }

    return Array.from(grouped, ([name, errors]) => ({ name, errors }));
}
