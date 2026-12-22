import type { HttpClient, HttpRequest, HttpResponse } from "../http-client";
import { HttpClientDecorator } from "./http-client.decorator";

/** Lấy token của người đăng nhập (vd đọc cookie httpOnly ở server); `undefined` = khách. */
export type AuthTokenProvider = () => Promise<string | undefined> | string | undefined;

/**
 * (Server) Gắn `Authorization: Bearer <token>` khi có phiên đăng nhập. Không biết token nằm ở đâu: nguồn token do
 * resolver truyền vào (server: cookie `AUTH_COOKIE`). Phía trình duyệt KHÔNG dùng decorator này — gateway tự gắn token.
 */
export class AuthTokenHttpClient extends HttpClientDecorator {
    constructor(
        inner: HttpClient,
        private readonly getToken: AuthTokenProvider,
    ) {
        super(inner);
    }

    override async request<T = unknown, TBody = unknown>(request: HttpRequest<TBody>): Promise<HttpResponse<T>> {
        const token = await this.getToken();
        if (!token) return this.inner.request<T, TBody>(request);
        return this.inner.request<T, TBody>({ ...request, headers: { ...request.headers, Authorization: `Bearer ${token}` } });
    }
}
