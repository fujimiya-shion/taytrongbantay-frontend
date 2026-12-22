import type { ApiException } from "@/lib/http/api-exception";
import type { UpdateProfileRequest } from "@/sites/quiz.taytrongbantay.com/dtos/profile.dto";

import type { ChurchSelection } from "./church-selection";

export interface UpdateProfileFormValues {
    email: string;
    fullName: string;
    church: ChurchSelection;
    birthDate: string;
}

export interface ChangePasswordFormValues {
    currentPassword: string;
    password: string;
    passwordConfirmation: string;
}

const PROFILE_FIELD_MAP: Record<string, keyof UpdateProfileFormValues> = {
    full_name: "fullName",
    church_id: "church",
    church_other: "church",
    birth_date: "birthDate",
};

const PASSWORD_FIELD_MAP: Record<string, keyof ChangePasswordFormValues> = {
    current_password: "currentPassword",
    password: "password",
    password_confirmation: "passwordConfirmation",
};

/** Chuyển dữ liệu form sửa hồ sơ sang payload `PUT /profile` khớp `UpdateProfileRequest`. */
export function toUpdateProfileRequest(values: UpdateProfileFormValues): UpdateProfileRequest {
    const isOtherChurch = values.church.churchOther !== null;

    return {
        full_name: values.fullName.trim(),
        church_id: isOtherChurch ? null : values.church.churchId,
        church_other: isOtherChurch ? values.church.churchOther!.trim() : null,
        birth_date: values.birthDate.trim(),
    };
}

/** Map lỗi 422 từ `PUT /profile` sang `form.setFields` (gộp `church_id`/`church_other` vào ô `church`). */
export function mapProfileValidationErrors(error: ApiException): Array<{ name: keyof UpdateProfileFormValues; errors: string[] }> {
    const grouped = new Map<keyof UpdateProfileFormValues, string[]>();

    for (const [backendField, formField] of Object.entries(PROFILE_FIELD_MAP)) {
        const message = error.firstFieldError(backendField);
        if (!message) continue;
        const list = grouped.get(formField) ?? [];
        if (!list.includes(message)) list.push(message);
        grouped.set(formField, list);
    }

    return Array.from(grouped, ([name, errors]) => ({ name, errors }));
}

/** Map lỗi 422 từ `PUT /auth/change-password` (gồm sai mật khẩu hiện tại `current_password`) sang `form.setFields`. */
export function mapChangePasswordValidationErrors(
    error: ApiException,
): Array<{ name: keyof ChangePasswordFormValues; errors: string[] }> {
    return Object.entries(PASSWORD_FIELD_MAP)
        .filter(([field]) => error.firstFieldError(field))
        .map(([field, name]) => ({ name, errors: [error.firstFieldError(field) as string] }));
}
