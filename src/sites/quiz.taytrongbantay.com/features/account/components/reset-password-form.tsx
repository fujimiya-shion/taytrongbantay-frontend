"use client";

import { Button, Form, Input, Result } from "antd";
import { useTranslations } from "next-intl";
import { useState } from "react";

import { LinkButton } from "@/sites/quiz.taytrongbantay.com/components/link-button";

import { useAccountRules } from "../hooks/use-account-rules";
import { AuthCard } from "./auth-card";

/** Đặt lại mật khẩu — UI. Đọc token/email từ link và gọi API thuộc #15. */
export function ResetPasswordForm() {
    const t = useTranslations("quiz.auth");
    const rules = useAccountRules();
    const [done, setDone] = useState(false);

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

    return (
        <AuthCard title={t("resetPassword.title")} description={t("resetPassword.description")}>
            <Form layout="vertical" requiredMark={false} onFinish={() => setDone(true)}>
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
                <Button type="primary" htmlType="submit" size="large" block>
                    {t("resetPassword.submit")}
                </Button>
            </Form>
        </AuthCard>
    );
}
