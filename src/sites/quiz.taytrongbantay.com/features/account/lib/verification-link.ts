import type { VerificationLink } from "@/sites/quiz.taytrongbantay.com/dtos/email-verification.dto";
import { ACCOUNT_TYPES, type AccountType } from "@/sites/quiz.taytrongbantay.com/entities/account.entity";

/** Path link xác thực của backend: `.../auth/email/verify/{type}/{id}/{hash}` (prefix `/api/v1` hoặc khác đều nhận). */
const VERIFY_PATH = /\/auth\/email\/verify\/([^/]+)\/(\d+)\/([A-Za-z0-9]+)\/?$/;

/**
 * Đọc link xác thực trong email. Backend gửi `<trang verify-email>?url=<link API đã ký>`
 * (`EMAIL_VERIFICATION_FRONTEND_URL`). Chỉ lấy loại tài khoản, id, hash, `expires`, `signature`; host của link
 * bị bỏ qua — frontend luôn gọi backend của mình, không bao giờ gọi URL lấy từ query (chống SSRF).
 * Link sai dạng → `null` (hiển thị "không hợp lệ").
 */
export function parseVerificationLink(raw: string | null | undefined): VerificationLink | null {
    if (!raw) return null;

    let url: URL;
    try {
        url = new URL(raw, "http://link.invalid");
    } catch {
        return null;
    }

    const match = VERIFY_PATH.exec(url.pathname);
    const expires = url.searchParams.get("expires");
    const signature = url.searchParams.get("signature");
    if (!match || !expires || !signature) return null;

    const [, type, id, hash] = match;
    if (!ACCOUNT_TYPES.includes(type as AccountType)) return null;

    return { accountType: type as AccountType, id, hash, expires, signature };
}
