"use client";

import { Alert, Button, Form, Input, Result } from "antd";
import { useTranslations } from "next-intl";
import { useEffect } from "react";

import { ApiErrorCode } from "@/lib/http/api-exception";
import { LinkButton } from "@/sites/quiz.taytrongbantay.com/components/link-button";

import { useAccountRules } from "../hooks/use-account-rules";
import {
    isInvalidResetTokenError,
    mapResetPasswordFieldErrors,
    type ResetPasswordFormValues,
    type ResetPasswordParams,
} from "../lib/password-reset";
import { useResetPasswordStore } from "../stores/reset-password.store";
import { AuthCard } from "./auth-card";

interface Props {
    /** Tham số `token`, `email`, `account_type` đọc từ link trong email; `null` nếu link thiếu hoặc sai định dạng. */
    params: ResetPasswordParams | null;
}

/**
 * Đặt lại mật khẩu (#15) — gửi `POST /auth/reset-password` với token/email/account_type từ link email.
 * Link thiếu tham số hoặc token sai/hết hạn → hiện màn thông báo kèm lối tắt yêu cầu liên kết mới.
 */
export function ResetPasswordForm({ params }: Props) {
    const t = useTranslations("quiz.auth");
    const tErrors = useTranslations("errors");
    const rules = useAccountRules();
    const [form] = Form.useForm<ResetPasswordFormValues>();
    const { submitting, done, error, submit, reset } = useResetPasswordStore();

    useEffect(() => reset, [reset]);

    const mappedFieldErrors = error?.code === ApiErrorCode.Validation ? mapResetPasswordFieldErrors(error) : [];

    useEffect(() => {
        if (error?.code !== ApiErrorCode.Validation) return;
        const fields = mapResetPasswordFieldErrors(error);
        if (fields.length > 0) form.setFields(fields);
    }, [error, form]);

    if (!params || (error && isInvalidResetTokenError(error))) {
        return (
            <AuthCard title={t("resetPassword.title")}>
                <Result
                    status="error"
                    title={t("resetPassword.invalidLinkTitle")}
                    subTitle={t("resetPassword.invalidLinkDescription")}
                    extra={<LinkButton href="/forgot-password">{t("resetPassword.requestNewLink")}</LinkButton>}
                />
            </AuthCard>
        );
    }

    if (done) {
        return (
            <AuthCard title={t("resetPassword.title")}>
                <Result
                    status="success"
                    title={t("resetPassword.doneTitle")}
                    subTitle={t("resetPassword.doneDescription")}
                    extra={<LinkButton href="/sign-in">{t("resetPassword.signIn")}</LinkButton>}
                />
            </AuthCard>
        );
    }

    const errorMessage = !error || (error.code === ApiErrorCode.Validation && mappedFieldErrors.length > 0) ? null : tErrors(error.code);

    return (
        <AuthCard title={t("resetPassword.title")} description={t("resetPassword.description")}>
            <Form<ResetPasswordFormValues>
                form={form}
                layout="vertical"
                requiredMark={false}
                onFinish={(values) =>
                    submit({
                        token: params.token,
                        email: params.email,
                        account_type: params.accountType,
                        password: values.password,
                        password_confirmation: values.passwordConfirmation,
                    })}
                disabled={submitting}
            >
                {errorMessage && <Alert type="error" showIcon title={errorMessage} className="mb-5" role="alert" />}
                <Form.Item name="password" label={t("fields.newPassword")} rules={rules.password}>
                    <Input.Password autoComplete="new-password" />
                </Form.Item>
                <Form.Item
                    name="passwordConfirmation"
                    label={t("fields.passwordConfirmation")}
                    dependencies={["password"]}
                    rules={rules.passwordConfirmation("password")}
                >
                    <Input.Password autoComplete="new-password" />
                </Form.Item>
                <Button type="primary" htmlType="submit" size="large" block loading={submitting}>
                    {t("resetPassword.submit")}
                </Button>
            </Form>
        </AuthCard>
    );
}
