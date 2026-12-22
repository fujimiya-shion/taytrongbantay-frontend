"use client";

import { Alert, Button, Form, Input } from "antd";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useEffect } from "react";

import { ApiErrorCode } from "@/lib/http/api-exception";
import { AccountType } from "@/sites/quiz.taytrongbantay.com/entities/account.entity";

import { useAccountRules } from "../hooks/use-account-rules";
import { EMPTY_CHURCH_SELECTION } from "../lib/church-selection";
import { mapRegisterValidationErrors, toRegisterAccountRequest, type RegisterFormValues } from "../lib/registration";
import { useRegisterStore } from "../stores/register.store";
import { AccountTypeField } from "./account-type-field";
import { AuthCard } from "./auth-card";
import { BirthDateInput } from "./birth-date-input";
import { ChurchPicker } from "./church-picker";

export type { RegisterFormValues };

/**
 * Form đăng ký 6 trường (BRD §3, #12).
 * Validate phía client, gửi `POST /auth/register` qua store, gắn lỗi 422 theo từng ô (`form.setFields`),
 * và chuyển sang màn "Chờ duyệt" (`/register/pending`) khi tạo tài khoản thành công.
 */
export function RegisterForm() {
    const t = useTranslations("quiz.auth");
    const tErrors = useTranslations("errors");
    const rules = useAccountRules();
    const router = useRouter();
    const [form] = Form.useForm<RegisterFormValues>();
    const { submitting, error, register, reset } = useRegisterStore();

    useEffect(() => reset, [reset]);

    const mappedFieldErrors = error?.code === ApiErrorCode.Validation ? mapRegisterValidationErrors(error) : [];

    useEffect(() => {
        if (error?.code !== ApiErrorCode.Validation) return;
        const fields = mapRegisterValidationErrors(error);
        if (fields.length > 0) form.setFields(fields);
    }, [error, form]);

    async function handleFinish(values: RegisterFormValues) {
        const account = await register(toRegisterAccountRequest(values));
        if (!account) return;
        router.push("/register/pending");
    }

    const errorMessage = !error || (error.code === ApiErrorCode.Validation && mappedFieldErrors.length > 0) ? null : tErrors(error.code);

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
                onFinish={handleFinish}
                disabled={submitting}
            >
                {errorMessage && <Alert type="error" showIcon title={errorMessage} className="mb-5" role="alert" />}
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
                <Button type="primary" htmlType="submit" size="large" block loading={submitting}>
                    {t("register.submit")}
                </Button>
            </Form>
        </AuthCard>
    );
}
