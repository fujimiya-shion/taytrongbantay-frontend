import { CSRF_COOKIE, CSRF_HEADER } from "@/lib/http/gateway-constants";

import type { HttpClient, HttpRequest, HttpResponse } from "../http-client";
import { HttpClientDecorator } from "./http-client.decorator";

function readCookie(name: string, cookieString: string): string | undefined {
    for (const part of cookieString.split(";")) {
        const [key, ...rest] = part.trim().split("=");
        if (key === name) return decodeURIComponent(rest.join("="));
    }
    return undefined;
}

/** (Client) Gắn CSRF token từ cookie vào header cho MỌI request đi qua gateway. */
export class CsrfHttpClient extends HttpClientDecorator {
    constructor(
        inner: HttpClient,
        private readonly getCookieString: () => string = () => (typeof document === "undefined" ? "" : document.cookie),
    ) {
        super(inner);
    }

    override request<T = unknown, TBody = unknown>(request: HttpRequest<TBody>): Promise<HttpResponse<T>> {
        const token = readCookie(CSRF_COOKIE, this.getCookieString());
        if (!token) return this.inner.request<T, TBody>(request);
        return this.inner.request<T, TBody>({ ...request, headers: { ...request.headers, [CSRF_HEADER]: token } });
    }
}
