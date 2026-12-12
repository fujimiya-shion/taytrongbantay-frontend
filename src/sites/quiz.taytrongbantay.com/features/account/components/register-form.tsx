"use client";

import { Button, Form, Input } from "antd";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";

import { useAccountRules } from "../hooks/use-account-rules";
import { AccountType } from "@/sites/quiz.taytrongbantay.com/entities/account.entity";
import { EMPTY_CHURCH_SELECTION, type ChurchSelection } from "../lib/church-selection";
import { AccountTypeField } from "./account-type-field";
import { AuthCard } from "./auth-card";
import { BirthDateInput } from "./birth-date-input";
import { ChurchPicker } from "./church-picker";

export interface RegisterFormValues {
    fullName: string;
    email: string;
    accountType: AccountType;
    church: ChurchSelection;
    birthDate: string;
    password: string;
    passwordConfirmation: string;
}

/**
 * Form đăng ký 6 trường (BRD §3) — UI + validate phía client. Gửi thật `POST /api/v1/auth/register` và gắn lỗi 422
 * theo từng ô (`form.setFields`) thuộc #12; hiện tại hợp lệ thì chuyển sang màn "Chờ duyệt".
 */
export function RegisterForm() {
    const t = useTranslations("quiz.auth");
    const rules = useAccountRules();
    const router = useRouter();
    const [form] = Form.useForm<RegisterFormValues>();

    return (
        <AuthCard
            title={t("register.title")}
            description={t("register.description")}
            footer={
                <>
                    {t("register.haveAccount")}{" "}
                    <Link href="/sign-in" className="font-semibold text-brand-strong hover:underline">
                        {t("register.signIn")}
                    </Link>
                </>
            }
        >
            <Form<RegisterFormValues>
                form={form}
                layout="vertical"
                requiredMark={false}
                initialValues={{ accountType: AccountType.Youth, church: EMPTY_CHURCH_SELECTION }}
                onFinish={() => router.push("/register/pending")}
            >
                <Form.Item name="accountType" label={t("accountType.label")} rules={rules.accountType}>
                    <AccountTypeField />
                </Form.Item>
                <div className="grid gap-x-4 sm:grid-cols-2">
                    <Form.Item name="fullName" label={t("fields.fullName")} rules={rules.fullName}>
                        <Input autoComplete="name" placeholder={t("fields.fullNamePlaceholder")} />
                    </Form.Item>
                    <Form.Item name="birthDate" label={t("fields.birthDate")} rules={rules.birthDate}>
                        <BirthDateInput />
                    </Form.Item>
                </div>
                <Form.Item name="email" label={t("fields.email")} rules={rules.email}>
                    <Input type="email" autoComplete="email" placeholder={t("fields.emailPlaceholder")} />
                </Form.Item>
                <Form.Item name="church" label={t("fields.church")} rules={rules.church}>
                    <ChurchPicker />
                </Form.Item>
                <div className="grid gap-x-4 sm:grid-cols-2">
                    <Form.Item name="password" label={t("fields.password")} rules={rules.password}>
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
                </div>
                <Button type="primary" htmlType="submit" size="large" block>
                    {t("register.submit")}
                </Button>
            </Form>
        </AuthCard>
    );
}
