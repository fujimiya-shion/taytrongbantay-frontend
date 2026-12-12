"use client";

import type { FormRule } from "antd";
import { useTranslations } from "next-intl";
import { useMemo } from "react";

import { isChurchSelectionComplete, type ChurchSelection } from "../lib/church-selection";
import { EMAIL_MAX, fullNameIssue, isFutureDate, parseDmyDate, PASSWORD_MIN } from "../lib/validation";

/**
 * `rules` antd Form của nhóm màn tài khoản, ghép từ hàm thuần trong `lib/validation.ts` + câu thông báo i18n.
 * Lỗi 422 từ backend (khi nối API) gắn vào ô bằng `form.setFields` — không thay các rule này.
 */
export function useAccountRules() {
    const t = useTranslations("quiz.auth");

    return useMemo(() => {
        const required = (field: string): FormRule => ({ required: true, message: t("validation.required", { field }) });

        const fullName: FormRule[] = [
            required(t("fields.fullName").toLowerCase()),
            {
                validator: async (_, value: string | undefined) => {
                    const issue = value ? fullNameIssue(value) : null;
                    if (issue === "length") throw new Error(t("validation.fullNameLength"));
                    if (issue === "chars") throw new Error(t("validation.fullNameChars"));
                },
            },
        ];

        const email: FormRule[] = [
            required(t("fields.email").toLowerCase()),
            { type: "email", message: t("validation.email") },
            { max: EMAIL_MAX, message: t("validation.email") },
        ];

        const accountType: FormRule[] = [
            { required: true, message: t("validation.requiredSelect", { field: t("accountType.label").toLowerCase() }) },
        ];

        const church: FormRule[] = [
            {
                validator: async (_, value: ChurchSelection | undefined) => {
                    if (!isChurchSelectionComplete(value)) throw new Error(t("validation.churchRequired"));
                },
            },
        ];

        const birthDate: FormRule[] = [
            required(t("fields.birthDate").toLowerCase()),
            {
                validator: async (_, value: string | undefined) => {
                    if (!value) return;
                    const date = parseDmyDate(value);
                    if (!date) throw new Error(t("validation.required", { field: t("fields.birthDatePlaceholder") }));
                    if (isFutureDate(date, new Date())) throw new Error(t("validation.birthDateFuture"));
                },
            },
        ];

        const password: FormRule[] = [
            required(t("fields.password").toLowerCase()),
            { min: PASSWORD_MIN, message: t("validation.passwordMin") },
        ];

        /** Dùng với `dependencies={[passwordField]}` trên Form.Item nhập lại. */
        const passwordConfirmation = (passwordField: string): FormRule[] => [
            required(t("fields.passwordConfirmation").toLowerCase()),
            ({ getFieldValue }) => ({
                validator: async (_, value: string | undefined) => {
                    if (value && value !== getFieldValue(passwordField)) throw new Error(t("validation.passwordMismatch"));
                },
            }),
        ];

        return { fullName, email, accountType, church, birthDate, password, passwordConfirmation };
    }, [t]);
}
