/**
 * Endpoint riêng của site quiz.taytrongbantay.com — path tương đối như `shared/constants/endpoints.ts` (không gồm `/api`, `/api/v1`).
 * Endpoint dùng ở ≥ 2 site thì chuyển sang `shared/constants/endpoints.ts`.
 */
export const QuizEndpoints = {
    /** Đặc biệt: map sang `/up` của Laravel, nằm ngoài `/api/v1` (BACKEND_ROOT_ROUTES). */
    health: "/health",
    /** Catalog (#114 — backend chưa có: path / query theo mô tả issue, đối chiếu lại khi backend merge). */
    churches: {
        index: "/churches",
        detail: (id: number) => `/churches/${id}`,
        provinces: "/provinces",
    },
    /** Tài khoản đang đăng nhập (#106 — backend chưa có). */
    account: {
        me: "/me",
    },
    /** Quên / đặt lại mật khẩu (#104). */
    passwordReset: {
        forgot: "/auth/forgot-password",
        reset: "/auth/reset-password",
    },
} as const;
