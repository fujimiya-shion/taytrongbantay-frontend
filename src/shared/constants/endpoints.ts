/**
 * Endpoint dùng chung nhiều site. Endpoint chỉ một site dùng khai báo trong `sites/<domain>/constants/endpoints.ts`.
 * Đường dẫn endpoint tương đối (không gồm `/api` của gateway hay `/api/v1` của backend).
 * Client: `/api` + path (gateway). Server: BACKEND_URL + `/api/v1` + path (xem server/backend/backend-url.ts).
 */
export const ApiEndpoints = {
    auth: {
        register: "/auth/register",
        /** Gateway bắt riêng hai path này để ghi / xóa cookie phiên (`server/security/auth-session.ts`). */
        login: "/auth/login",
        logout: "/auth/logout",
    },
} as const;
