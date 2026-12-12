"use client";

import { Button, Form, Input } from "antd";
import Link from "next/link";
import { useTranslations } from "next-intl";

import { useNotifier } from "@/shared/hooks/use-notifier";

import { useAccountRules } from "../hooks/use-account-rules";
import { AccountType } from "@/sites/quiz.taytrongbantay.com/entities/account.entity";
import { AccountTypeField } from "./account-type-field";
import { AuthCard } from "./auth-card";

interface SignInFormValues {
    accountType: AccountType;
    email: string;
    password: string;
}

/** Form đăng nhập — UI + validate. Gọi API, lưu token, xử lý trạng thái tài khoản thuộc #14. */
export function SignInForm() {
    const t = useTranslations("quiz.auth");
    const tStates = useTranslations("quiz.states");
    const rules = useAccountRules();
    const notifier = useNotifier();

    return (
        <AuthCard
            title={t("signIn.title")}
            description={t("signIn.description")}
            footer={
                <>
                    {t("signIn.noAccount")}{" "}
                    <Link href="/register" className="font-semibold text-brand-strong hover:underline">
                        {t("signIn.register")}
                    </Link>
                </>
            }
        >
            <Form<SignInFormValues>
                layout="vertical"
                requiredMark={false}
                initialValues={{ accountType: AccountType.Youth }}
                onFinish={() => notifier.info(tStates("comingSoon"))}
            >
                <Form.Item name="accountType" label={t("accountType.label")} rules={rules.accountType}>
                    <AccountTypeField variant="segmented" />
                </Form.Item>
                <Form.Item name="email" label={t("fields.email")} rules={rules.email}>
                    <Input type="email" autoComplete="email" placeholder={t("fields.emailPlaceholder")} />
                </Form.Item>
                <Form.Item name="password" label={t("fields.password")} rules={[rules.password[0]]}>
                    <Input.Password autoComplete="current-password" />
                </Form.Item>
                <div className="-mt-2 mb-4 text-right">
                    <Link href="/forgot-password" className="font-semibold text-brand-strong hover:underline">
                        {t("signIn.forgotPassword")}
                    </Link>
                </div>
                <Button type="primary" htmlType="submit" size="large" block>
                    {t("signIn.submit")}
                </Button>
            </Form>
        </AuthCard>
    );
}
