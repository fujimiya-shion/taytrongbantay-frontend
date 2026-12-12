import { Result } from "antd";
import { useTranslations } from "next-intl";

import { LinkButton } from "@/sites/quiz.taytrongbantay.com/components/link-button";

import { AuthCard } from "./auth-card";
import { ResendVerificationForm } from "./resend-verification-form";

export const VERIFY_EMAIL_STATUSES = ["sent", "verified", "expired", "invalid"] as const;
export type VerifyEmailStatus = (typeof VERIFY_EMAIL_STATUSES)[number];

export function toVerifyEmailStatus(value: unknown): VerifyEmailStatus {
    return VERIFY_EMAIL_STATUSES.includes(value as VerifyEmailStatus) ? (value as VerifyEmailStatus) : "sent";
}

const RESULT_STATUS = { sent: "info", verified: "success", expired: "warning", invalid: "error" } as const;

/**
 * Kết quả xác thực email (#13) theo `?status=` — sent (vừa gửi) / verified / expired / invalid.
 * Hết hạn / không hợp lệ / vừa gửi → có form gửi lại. Gọi API xác thực (signed URL) thuộc #13.
 */
export function VerifyEmailResult({ status }: { status: VerifyEmailStatus }) {
    const t = useTranslations("quiz.auth.verifyEmail");

    return (
        <AuthCard title={t("meta.title")}>
            <Result
                status={RESULT_STATUS[status]}
                title={<h2 className="font-display text-2xl font-extrabold">{t(`${status}.title`)}</h2>}
                subTitle={t(`${status}.description`)}
                extra={status === "verified" ? <LinkButton href="/">{t("home")}</LinkButton> : <ResendVerificationForm />}
            />
        </AuthCard>
    );
}
