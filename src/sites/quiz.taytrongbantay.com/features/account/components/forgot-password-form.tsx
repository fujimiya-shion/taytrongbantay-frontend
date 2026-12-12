"use client";

import { Button, Form, Input, Result } from "antd";
import { useTranslations } from "next-intl";
import { useState } from "react";

import { LinkButton } from "@/sites/quiz.taytrongbantay.com/components/link-button";

import { useAccountRules } from "../hooks/use-account-rules";
import { AccountType } from "@/sites/quiz.taytrongbantay.com/entities/account.entity";
import { AccountTypeField } from "./account-type-field";
import { AuthCard } from "./auth-card";

/** Quên mật khẩu — UI. Gửi thật (password broker theo loại tài khoản) thuộc #15; chuyển `sent` sang store khi nối API. */
export function ForgotPasswordForm() {
    const t = useTranslations("quiz.auth");
    const rules = useAccountRules();
    // Chỉ đổi giao diện sau khi gửi (UI cục bộ, chưa có dữ liệu API).
    const [sent, setSent] = useState(false);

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

    return (
        <AuthCard title={t("forgotPassword.title")} description={t("forgotPassword.description")}>
            <Form layout="vertical" requiredMark={false} initialValues={{ accountType: AccountType.Youth }} onFinish={() => setSent(true)}>
                <Form.Item name="accountType" label={t("accountType.label")} rules={rules.accountType}>
                    <AccountTypeField variant="segmented" />
                </Form.Item>
                <Form.Item name="email" label={t("fields.email")} rules={rules.email}>
                    <Input type="email" autoComplete="email" placeholder={t("fields.emailPlaceholder")} />
                </Form.Item>
                <Button type="primary" htmlType="submit" size="large" block>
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
