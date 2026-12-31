import type { DataSource } from "@/lib/ioc/data-source";

/**
 * Nguồn dữ liệu của từng repository trong site quiz — ĐỔI MỘT DÒNG để chuyển binding (cả client lẫn server):
 * - `"mock"`: `Mock<X>Repository` + dữ liệu `repositories/<x>/<x>.mock.ts` (backend chưa có endpoint);
 * - `"api"`: `<X>Repository` gọi backend.
 * Backend xong endpoint → đổi sang `"api"`, chạy test repository, kiểm tra màn hình; xóa mock khi không còn cần.
 */
export const QUIZ_DATA_SOURCES = {
    /** GET /churches, /churches/{id}, /provinces — backend #114. */
    church: "api",
    /** GET /profile (#106), POST /auth/login|logout (#102) — backend đã có. */
    account: "api",
} satisfies Record<string, DataSource>;

/** Độ trễ giả lập của repository mock (để thấy trạng thái loading); test chạy không trễ. */
export const MOCK_LATENCY_MS = process.env.NODE_ENV === "test" ? 0 : 300;
