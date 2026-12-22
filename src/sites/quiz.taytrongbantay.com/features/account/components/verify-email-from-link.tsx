import { connection } from "next/server";

import { ApiErrorCode } from "@/lib/http/api-exception";
import { resolveQuizServer } from "@/sites/quiz.taytrongbantay.com/ioc/server";
import { QUIZ_TOKENS } from "@/sites/quiz.taytrongbantay.com/ioc/tokens";

import { parseVerificationLink } from "../lib/verification-link";
import { type VerifyEmailStatus, VerifyEmailResult } from "./verify-email-result";

/**
 * (Server) Mở link trong email `/verify-email?url=<link API đã ký>` → gọi backend xác thực ngay khi render,
 * hiển thị kết quả (#13). Link sai dạng → "không hợp lệ", không gọi backend.
 * Gọi lại link đã dùng vẫn an toàn: backend trả `already_verified` (vẫn là thành công).
 */
export async function VerifyEmailFromLink({ url, retryHref }: { url: string; retryHref: string }) {
    await connection();

    const link = parseVerificationLink(url);
    if (!link) return <VerifyEmailResult status="invalid" />;

    const result = await resolveQuizServer(QUIZ_TOKENS.EmailVerificationRepository).verify(link);
    return <VerifyEmailResult status={statusOf(result.ok ? null : result.error)} accountType={link.accountType} retryHref={retryHref} />;
}

/** 410 `VerificationLinkExpiredException` → hết hạn; 403 chữ ký sai / 404 tài khoản không còn → không hợp lệ. */
function statusOf(error: { httpStatus: number | null; code: ApiErrorCode } | null): VerifyEmailStatus {
    if (!error) return "verified";
    if (error.httpStatus === 410) return "expired";
    if (error.httpStatus === 403 || error.httpStatus === 404 || error.code === ApiErrorCode.Validation) return "invalid";
    return "failed";
}
