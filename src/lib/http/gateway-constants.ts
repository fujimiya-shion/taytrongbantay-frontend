/** Hằng số dùng chung giữa proxy, gateway (server) và axios (client). Không chứa bí mật. */

/** Cookie httpOnly chứa guard ký HMAC; chỉ được cấp khi trình duyệt tải trang thật. */
export const GUARD_COOKIE = "ttbt_gw";

/** Cookie JS đọc được, chứa CSRF token (cũng nằm trong payload guard). */
export const CSRF_COOKIE = "ttbt_csrf";

/** Header client gửi lại CSRF token (double-submit). */
export const CSRF_HEADER = "x-csrf-token";

/** Mã lỗi gateway trả về trong `error_code` khi chặn request. */
export const GATEWAY_FORBIDDEN_CODE = "GATEWAY_FORBIDDEN";
