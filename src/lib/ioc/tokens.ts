import type { HttpClient } from "@/lib/http/http-client";

import { createToken } from "./container";

/**
 * Token của lõi dùng chung. Token của từng site khai báo trong `sites/<domain>/ioc/tokens.ts`.
 * Không dùng string key hay symbol tự tạo ở nơi khác.
 */
export const TOKENS = {
    HttpClient: createToken<HttpClient>("HttpClient"),
} as const;
