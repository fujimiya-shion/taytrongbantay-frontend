import type { HttpClient, HttpRequest, HttpResponse } from "../http-client";
import { HttpClientDecorator } from "./http-client.decorator";

export interface RetryOptions {
    /** Số lần thử lại (không tính lần đầu). */
    retries: number;
    baseDelayMs: number;
    retryOnStatuses: readonly number[];
    sleep?: (ms: number) => Promise<void>;
}

const DEFAULT_OPTIONS: RetryOptions = {
    retries: 2,
    baseDelayMs: 200,
    retryOnStatuses: [502, 503, 504],
};

const defaultSleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

/** Chỉ thử lại request idempotent (GET), khi lỗi mạng hoặc status tạm thời; backoff lũy thừa. */
export class RetryHttpClient extends HttpClientDecorator {
    private readonly options: RetryOptions;

    constructor(inner: HttpClient, options: Partial<RetryOptions> = {}) {
        super(inner);
        this.options = { ...DEFAULT_OPTIONS, ...options };
    }

    override async request<T = unknown, TBody = unknown>(request: HttpRequest<TBody>): Promise<HttpResponse<T>> {
        const idempotent = (request.method ?? "GET") === "GET";
        const sleep = this.options.sleep ?? defaultSleep;

        for (let attempt = 0; ; attempt++) {
            const canRetry = idempotent && attempt < this.options.retries && !request.signal?.aborted;
            try {
                const response = await this.inner.request<T, TBody>(request);
                if (canRetry && this.options.retryOnStatuses.includes(response.status)) {
                    await sleep(this.options.baseDelayMs * 2 ** attempt);
                    continue;
                }
                return response;
            } catch (error) {
                if (!canRetry || isAbort(error)) throw error;
                await sleep(this.options.baseDelayMs * 2 ** attempt);
            }
        }
    }
}

function isAbort(error: unknown): boolean {
    const name = error instanceof Error ? error.name : "";
    return name === "AbortError" || name === "CanceledError" || name === "TimeoutError";
}
