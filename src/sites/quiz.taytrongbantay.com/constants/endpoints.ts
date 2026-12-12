/**
 * Endpoint riêng của site quiz.taytrongbantay.com — path tương đối như `shared/constants/endpoints.ts` (không gồm `/api`, `/api/v1`).
 * Endpoint dùng ở ≥ 2 site thì chuyển sang `shared/constants/endpoints.ts`.
 */
export const QuizEndpoints = {
    /** Đặc biệt: map sang `/up` của Laravel, nằm ngoài `/api/v1` (BACKEND_ROOT_ROUTES). */
    health: "/health",
} as const;
