import "server-only";

import { buildBackendUrl } from "@/server/backend/backend-url";
import { serverEnv } from "@/server/config/server-env";

import type { HttpClient, HttpRequest, HttpResponse } from "@/lib/http/http-client";
import { hasBody, isFormData, isJsonContentType } from "@/lib/http/http-utils";

/**
 * Transport phía server (Server Component). Gọi THẲNG backend (không vòng qua gateway `/api`),
 * URL backend chỉ tồn tại ở server nên vẫn được giấu khỏi trình duyệt.
 */
export class FetchHttpClient implements HttpClient {
    async request<T = unknown, TBody = unknown>(request: HttpRequest<TBody>): Promise<HttpResponse<T>> {
        const headers: Record<string, string> = { Accept: "application/json", ...request.headers };
        let body: BodyInit | undefined;

        if (hasBody(request.body)) {
            if (isFormData(request.body)) {
                body = request.body;
            } else {
                body = JSON.stringify(request.body);
                headers["Content-Type"] ??= "application/json";
            }
        }

        const timeout = AbortSignal.timeout(request.timeoutMs ?? serverEnv.backendTimeoutMs);
        const response = await fetch(buildBackendUrl(request.url, request.query), {
            method: request.method ?? "GET",
            headers,
            body,
            signal: request.signal ? AbortSignal.any([request.signal, timeout]) : timeout,
            cache: "no-store",
        });

        const contentType = response.headers.get("content-type");
        const data =
            response.status === 204
                ? null
                : request.responseType !== "text" && isJsonContentType(contentType)
                    ? await response.json().catch(() => null)
                    : await response.text();

        return {
            status: response.status,
            headers: Object.fromEntries(response.headers.entries()),
            data: data as T,
            durationMs: null,
        };
    }
}
