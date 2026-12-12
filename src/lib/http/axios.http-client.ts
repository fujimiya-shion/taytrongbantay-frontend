import axios, { type AxiosInstance } from "axios";

import type { HttpClient, HttpRequest, HttpResponse } from "./http-client";
import { appendQuery, normalizePath } from "./http-utils";

const DEFAULT_TIMEOUT_MS = 15_000;

/**
 * Transport phía trình duyệt. Chỉ gọi gateway cùng origin (`/api/...`), không bao giờ gọi thẳng backend.
 * Dùng qua IoC (resolver client: `lib/ioc/client-resolver.ts` / `sites/<domain>/ioc/client.ts`), không import trực tiếp trong component/store.
 */
export class AxiosHttpClient implements HttpClient {
    private readonly axios: AxiosInstance;

    constructor(baseURL = "/api", instance?: AxiosInstance) {
        this.axios =
            instance ??
            axios.create({
                baseURL,
                withCredentials: false, // cùng origin: cookie tự gửi kèm
                timeout: DEFAULT_TIMEOUT_MS,
                validateStatus: () => true,
                headers: { Accept: "application/json" },
            });
    }

    async request<T = unknown, TBody = unknown>(request: HttpRequest<TBody>): Promise<HttpResponse<T>> {
        const response = await this.axios.request({
            url: normalizePath(request.url),
            method: request.method ?? "GET",
            params: appendQuery(new URLSearchParams(), request.query),
            data: request.body,
            headers: request.headers,
            signal: request.signal,
            timeout: request.timeoutMs,
            responseType: request.responseType === "text" ? "text" : "json",
        });

        const headers: Record<string, string> = {};
        for (const [key, value] of Object.entries(response.headers ?? {})) {
            if (value !== undefined && value !== null) headers[key.toLowerCase()] = String(value);
        }

        return { status: response.status, headers, data: response.data as T, durationMs: null };
    }
}
