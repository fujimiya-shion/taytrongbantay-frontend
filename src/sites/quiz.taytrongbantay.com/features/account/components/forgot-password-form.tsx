"use client";

import { Alert, Button, Form, Input, Result } from "antd";
import { useTranslations } from "next-intl";
import { useEffect } from "react";

import { ApiErrorCode } from "@/lib/http/api-exception";
import { LinkButton } from "@/sites/quiz.taytrongbantay.com/components/link-button";
import { AccountType } from "@/sites/quiz.taytrongbantay.com/entities/account.entity";

import { useAccountRules } from "../hooks/use-account-rules";
import { mapForgotPasswordFieldErrors, type ForgotPasswordFormValues } from "../lib/password-reset";
import { useForgotPasswordStore } from "../stores/forgot-password.store";
import { AccountTypeField } from "./account-type-field";
import { AuthCard } from "./auth-card";

/**
 * Quên mật khẩu (#15) — gửi `POST /auth/forgot-password` theo loại tài khoản (backend có throttle 5/phút).
 * Thành công luôn hiển thị cùng một thông báo để không lộ email nào đã đăng ký.
 */
export function ForgotPasswordForm() {
    const t = useTranslations("quiz.auth");
    const tErrors = useTranslations("errors");
    const rules = useAccountRules();
    const [form] = Form.useForm<ForgotPasswordFormValues>();
    const { submitting, sent, error, submit, reset } = useForgotPasswordStore();

    useEffect(() => reset, [reset]);

    const mappedFieldErrors = error?.code === ApiErrorCode.Validation ? mapForgotPasswordFieldErrors(error) : [];

    useEffect(() => {
        if (error?.code !== ApiErrorCode.Validation) return;
        const fields = mapForgotPasswordFieldErrors(error);
        if (fields.length > 0) form.setFields(fields);
    }, [error, form]);

    if (sent) {
        return (
            <AuthCard title={t("forgotPassword.title")}>
                <Result
                    status="success"
                    title={t("forgotPassword.sentTitle")}
                    subTitle={t("forgotPassword.sentDescription")}
                    extra={<LinkButton href="/sign-in">{t("forgotPassword.backToSignIn")}</LinkButton>}
                />
            </AuthCard>
        );
    }

    const errorMessage = !error || (error.code === ApiErrorCode.Validation && mappedFieldErrors.length > 0) ? null : tErrors(error.code);

    return (
        <AuthCard title={t("forgotPassword.title")} description={t("forgotPassword.description")}>
            <Form<ForgotPasswordFormValues>
                form={form}
                layout="vertical"
                requiredMark={false}
                initialValues={{ accountType: AccountType.Youth }}
                onFinish={(values) => submit({ email: values.email.trim(), account_type: values.accountType })}
                disabled={submitting}
            >
                {errorMessage && <Alert type="error" showIcon title={errorMessage} className="mb-5" role="alert" />}
                <Form.Item name="accountType" label={t("accountType.label")} rules={rules.accountType}>
                    <AccountTypeField variant="segmented" />
                </Form.Item>
                <Form.Item name="email" label={t("fields.email")} rules={rules.email}>
                    <Input type="email" autoComplete="email" placeholder={t("fields.emailPlaceholder")} />
                </Form.Item>
                <Button type="primary" htmlType="submit" size="large" block loading={submitting}>
                    {t("forgotPassword.submit")}
                </Button>
                <div className="mt-4 text-center">
                    <LinkButton href="/sign-in" variant="ghost">
                        {t("forgotPassword.backToSignIn")}
                    </LinkButton>
                </div>
            </Form>
        </AuthCard>
    );
}
