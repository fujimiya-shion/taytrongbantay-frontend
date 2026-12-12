export type HttpMethod = "GET" | "POST" | "PUT" | "PATCH" | "DELETE";

export type QueryPrimitive = string | number | boolean;
export type QueryValue = QueryPrimitive | QueryPrimitive[] | null | undefined;
export type QueryParams = Record<string, QueryValue>;

export interface HttpRequest<TBody = unknown> {
    method?: HttpMethod;
    /** Đường dẫn endpoint (không gồm prefix `/api` hay `/api/v1`), vd `/auth/register`. */
    url: string;
    query?: QueryParams;
    /** Object → JSON; `FormData` gửi nguyên dạng multipart. */
    body?: TBody;
    headers?: Record<string, string>;
    signal?: AbortSignal;
    /** `json` (mặc định): parse JSON nếu response là JSON. `text`: luôn trả chuỗi. */
    responseType?: "json" | "text";
    timeoutMs?: number;
}

export interface HttpResponse<T = unknown> {
    status: number;
    headers: Record<string, string>;
    data: T;
    /** Thời gian một lần gọi transport, do `TimingHttpClient` gắn vào. */
    durationMs: number | null;
}

/**
 * Hợp đồng chung cho transport (axios ở client, fetch ở server) và mọi decorator.
 * Transport: resolve với MỌI HTTP status, chỉ reject khi lỗi mạng / timeout.
 * Việc biến status lỗi thành `ApiException` là của `ErrorNormalizingHttpClient`.
 */
export interface HttpClient {
    request<T = unknown, TBody = unknown>(request: HttpRequest<TBody>): Promise<HttpResponse<T>>;
}
