"use client";

import { Alert, Button, Form, Input } from "antd";
import { useTranslations } from "next-intl";
import { useEffect } from "react";

import { ApiErrorCode } from "@/lib/http/api-exception";
import { AccountType } from "@/sites/quiz.taytrongbantay.com/entities/account.entity";

import { useAccountRules } from "../hooks/use-account-rules";
import { useResendVerificationStore } from "../stores/resend-verification.store";
import { AccountTypeField } from "./account-type-field";

interface ResendFormValues {
    accountType: AccountType;
    email: string;
}

/**
 * Gửi lại email xác thực (#13) — `POST /auth/email/resend` (backend có throttle).
 * `accountType`: loại tài khoản đọc từ link cũ (nếu có) để chọn sẵn. Thông báo thành công luôn cùng một câu
 * (backend không cho biết email có trong hệ thống hay không).
 */
export function ResendVerificationForm({ accountType = AccountType.Youth }: { accountType?: AccountType }) {
    const t = useTranslations("quiz.auth");
    const tErrors = useTranslations("errors");
    const rules = useAccountRules();
    const [form] = Form.useForm<ResendFormValues>();
    const { submitting, sent, error, resend, reset } = useResendVerificationStore();

    useEffect(() => reset, [reset]);

    useEffect(() => {
        const message = error?.code === ApiErrorCode.Validation ? error.firstFieldError("email") : undefined;
        if (message) form.setFields([{ name: "email", errors: [message] }]);
    }, [error, form]);

    const errorMessage =
        !error || error.code === ApiErrorCode.Validation
            ? null
            : error.code === ApiErrorCode.TooManyRequests
                ? t("verifyEmail.resendTooMany")
                : tErrors(error.code);

    return (
        <Form<ResendFormValues>
            form={form}
            layout="vertical"
            requiredMark={false}
            initialValues={{ accountType }}
            onFinish={(values) => resend({ email: values.email.trim(), account_type: values.accountType })}
            disabled={submitting}
            className="text-left"
        >
            {sent && <Alert type="success" showIcon title={t("verifyEmail.resendSent")} className="mb-5" role="status" />}
            {errorMessage && <Alert type="error" showIcon title={errorMessage} className="mb-5" role="alert" />}
            <Form.Item name="accountType" label={t("accountType.label")} rules={rules.accountType}>
                <AccountTypeField variant="segmented" />
            </Form.Item>
            <Form.Item name="email" label={t("verifyEmail.resendTitle")} rules={rules.email}>
                <Input type="email" autoComplete="email" placeholder={t("fields.emailPlaceholder")} />
            </Form.Item>
            <Button type="primary" htmlType="submit" block loading={submitting}>
                {t("verifyEmail.resend")}
            </Button>
        </Form>
    );
}
