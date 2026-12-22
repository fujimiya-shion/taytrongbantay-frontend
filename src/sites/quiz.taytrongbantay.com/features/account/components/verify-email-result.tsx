import { Result } from "antd";
import { useTranslations } from "next-intl";

import { LinkButton } from "@/sites/quiz.taytrongbantay.com/components/link-button";
import type { AccountType } from "@/sites/quiz.taytrongbantay.com/entities/account.entity";

import { AuthCard } from "./auth-card";
import { ResendVerificationForm } from "./resend-verification-form";

/** `failed`: không gọi được backend (mạng / máy chủ lỗi) — link có thể vẫn đúng, cho thử lại. */
export const VERIFY_EMAIL_STATUSES = ["sent", "verified", "expired", "invalid", "failed"] as const;
export type VerifyEmailStatus = (typeof VERIFY_EMAIL_STATUSES)[number];

export function toVerifyEmailStatus(value: unknown): VerifyEmailStatus {
    return VERIFY_EMAIL_STATUSES.includes(value as VerifyEmailStatus) ? (value as VerifyEmailStatus) : "sent";
}

const RESULT_STATUS = { sent: "info", verified: "success", expired: "warning", invalid: "error", failed: "error" } as const;

interface Props {
    status: VerifyEmailStatus;
    /** Loại tài khoản đọc từ link (chọn sẵn trong form gửi lại). */
    accountType?: AccountType;
    /** `failed`: URL để thử xác thực lại (chính trang hiện tại). */
    retryHref?: string;
}

/**
 * Kết quả xác thực email (#13): sent (vừa gửi) / verified / expired / invalid / failed.
 * Hết hạn / không hợp lệ / vừa gửi → form gửi lại; lỗi máy chủ → nút thử lại.
 */
export function VerifyEmailResult({ status, accountType, retryHref }: Props) {
    const t = useTranslations("quiz.auth.verifyEmail");

    const extra =
        status === "verified" ? (
            <LinkButton href="/">{t("home")}</LinkButton>
        ) : status === "failed" && retryHref ? (
            <LinkButton href={retryHref}>{t("retry")}</LinkButton>
        ) : (
            <ResendVerificationForm accountType={accountType} />
        );

    return (
        <AuthCard title={t("meta.title")}>
            <Result
                status={RESULT_STATUS[status]}
                title={<h2 className="font-display text-2xl font-extrabold">{t(`${status}.title`)}</h2>}
                subTitle={t(`${status}.description`)}
                extra={extra}
            />
        </AuthCard>
    );
}
