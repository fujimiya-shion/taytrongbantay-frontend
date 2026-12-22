"use client";

import { Alert, Button, Form, Input } from "antd";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useEffect } from "react";

import { ApiErrorCode } from "@/lib/http/api-exception";
import { AccountType } from "@/sites/quiz.taytrongbantay.com/entities/account.entity";
import { useAuthStore } from "@/sites/quiz.taytrongbantay.com/stores/auth.store";

import { useAccountRules } from "../hooks/use-account-rules";
import { classifySignInError, postSignInPath } from "../lib/sign-in";
import { useSignInStore } from "../stores/sign-in.store";
import { AccountTypeField } from "./account-type-field";
import { AuthCard } from "./auth-card";

interface SignInFormValues {
    accountType: AccountType;
    email: string;
    password: string;
}

/** Field backend → field của form (lỗi 422 gắn vào ô tương ứng). */
const FIELD_NAMES = { email: "email", password: "password", account_type: "accountType" } as const;

/**
 * Form đăng nhập (#14). Gọi `POST /auth/login` qua store; token nằm trong cookie httpOnly do gateway ghi.
 * Thành công → đưa tài khoản vào `useAuthStore` (header hiện tên ngay, không gọi `/profile` lần nữa), chuyển tới
 * `?next=` (nếu an toàn) hoặc trang theo loại tài khoản, rồi `router.refresh()` để Server Component đọc cookie mới.
 * Lỗi sai mật khẩu / chưa duyệt / bị khóa / thử quá nhiều lần có thông báo riêng.
 */
export function SignInForm() {
    const t = useTranslations("quiz.auth");
    const tErrors = useTranslations("errors");
    const rules = useAccountRules();
    const router = useRouter();
    const [form] = Form.useForm<SignInFormValues>();
    const { submitting, error, signIn, reset } = useSignInStore();
    const setAccount = useAuthStore((state) => state.setAccount);

    useEffect(() => reset, [reset]);

    useEffect(() => {
        if (error?.code !== ApiErrorCode.Validation) return;
        form.setFields(
            Object.entries(FIELD_NAMES)
                .filter(([field]) => error.firstFieldError(field))
                .map(([field, name]) => ({ name, errors: [error.firstFieldError(field) as string] })),
        );
    }, [error, form]);

    async function handleFinish(values: SignInFormValues) {
        const account = await signIn({ email: values.email.trim(), password: values.password, account_type: values.accountType });
        if (!account) return;
        setAccount(account);

        // Đọc `?next=` lúc submit (event handler) — tránh `useSearchParams` buộc cả trang vào `<Suspense>`.
        const next = new URLSearchParams(window.location.search).get("next");
        router.replace(postSignInPath(account.accountType, next));
        router.refresh();
    }

    const errorKind = error ? classifySignInError(error) : null;
    const errorMessage = !error || error.code === ApiErrorCode.Validation ? null : errorKind ? t(`signIn.errors.${errorKind}`) : tErrors(error.code);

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
            {errorMessage && <Alert type={errorKind === "pending" ? "warning" : "error"} showIcon title={errorMessage} className="mb-6" role="alert" />}
            <Form<SignInFormValues>
                form={form}
                layout="vertical"
                requiredMark={false}
                initialValues={{ accountType: AccountType.Youth }}
                onFinish={handleFinish}
                disabled={submitting}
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
                <Button type="primary" htmlType="submit" size="large" block loading={submitting}>
                    {t("signIn.submit")}
                </Button>
            </Form>
        </AuthCard>
    );
}
