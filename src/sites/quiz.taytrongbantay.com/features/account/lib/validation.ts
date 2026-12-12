/**
 * Quy tắc validate phía client của nhóm màn tài khoản — bám BRD §3 và `RegisterAccountRequest` của backend
 * (full_name 2–100, email ≤ 255, birth_date d/m/Y ≤ hôm nay, password ≥ 8 + confirmed, church_id hoặc church_other).
 * Hàm thuần (không phụ thuộc antd / i18n) để test riêng; component chỉ ghép thành `rules` của Form.
 */

export const FULL_NAME_MIN = 2;
export const FULL_NAME_MAX = 100;
export const EMAIL_MAX = 255;
export const PASSWORD_MIN = 8;
export const CHURCH_OTHER_MAX = 255;

/** Chữ cái mọi ngôn ngữ (gồm tiếng Việt có dấu, dạng dựng sẵn hoặc tổ hợp), khoảng trắng, `'`, `.`, `-`. */
const FULL_NAME_PATTERN = /^[\p{L}\p{M}\s'.-]+$/u;

export type FullNameIssue = "length" | "chars";

export function fullNameIssue(value: string): FullNameIssue | null {
    const name = value.trim();
    if (name.length < FULL_NAME_MIN || name.length > FULL_NAME_MAX) return "length";
    if (!FULL_NAME_PATTERN.test(name)) return "chars";
    return null;
}

/** Ngày dạng `dd/mm/yyyy` (định dạng backend `d/m/Y`) → Date (giờ địa phương, 00:00); sai định dạng / ngày không tồn tại → null. */
export function parseDmyDate(value: string): Date | null {
    const match = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(value.trim());
    if (!match) return null;
    const [day, month, year] = [Number(match[1]), Number(match[2]), Number(match[3])];
    const date = new Date(year, month - 1, day);
    const exists = date.getFullYear() === year && date.getMonth() === month - 1 && date.getDate() === day;
    return exists && year >= 1900 ? date : null;
}

/** So sánh theo ngày (bỏ giờ): ngày sinh bằng hôm nay vẫn hợp lệ (backend `before_or_equal:today`). */
export function isFutureDate(date: Date, now: Date): boolean {
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    return date.getTime() > today.getTime();
}

/** Định dạng dần khi gõ ngày sinh: chỉ giữ số, tự chèn `/` → "01012010" thành "01/01/2010". */
export function formatDmyInput(value: string): string {
    const digits = value.replace(/\D/g, "").slice(0, 8);
    return [digits.slice(0, 2), digits.slice(2, 4), digits.slice(4)].filter(Boolean).join("/");
}
