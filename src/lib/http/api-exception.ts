/**
 * Lỗi chuẩn hóa của mọi lời gọi API. Repository không bao giờ ném lỗi khác ra ngoài.
 *
 * Backend có 2 format lỗi:
 *  - envelope ApiBehavior / BusinessException: `{ success: false, code, message, errors }`
 *  - validation 422 mặc định của Laravel FormRequest: `{ message, errors: { field: [msg] } }`
 * Gateway của frontend thêm `error_code` (vd `GATEWAY_FORBIDDEN`) để phân biệt lỗi phía Next.
 *
 * UI hiển thị thông báo bằng `t(exception.messageKey)` (i18n), KHÔNG hiển thị `message` thô của backend
 * ngoại trừ lỗi theo field (`fieldErrors`) để gắn vào form.
 */

export const ApiErrorCode = {
    Network: "NETWORK_ERROR",
    Timeout: "TIMEOUT",
    Validation: "VALIDATION_FAILED",
    Unauthorized: "UNAUTHORIZED",
    Forbidden: "FORBIDDEN",
    GatewayForbidden: "GATEWAY_FORBIDDEN",
    NotFound: "NOT_FOUND",
    Conflict: "CONFLICT",
    TooManyRequests: "TOO_MANY_REQUESTS",
    BadGateway: "BAD_GATEWAY",
    Server: "SERVER_ERROR",
    Unknown: "UNKNOWN",
} as const;

export type ApiErrorCode = (typeof ApiErrorCode)[keyof typeof ApiErrorCode];

/** Key i18n tương ứng, khai báo trong `shared/messages/<locale>/errors.json`. */
export type ApiErrorMessageKey = `errors.${ApiErrorCode}`;

export type FieldErrors = Record<string, string[]>;

type ApiExceptionInit = {
    code: ApiErrorCode;
    httpStatus?: number | null;
    message?: string;
    fieldErrors?: FieldErrors;
    cause?: unknown;
};

const KNOWN_CODES = new Set<string>(Object.values(ApiErrorCode));

function isRecord(value: unknown): value is Record<string, unknown> {
    return !!value && typeof value === "object" && !Array.isArray(value);
}

function normalizeFieldErrors(value: unknown): FieldErrors {
    if (!isRecord(value)) return {};
    const result: FieldErrors = {};
    for (const [field, messages] of Object.entries(value)) {
        if (typeof messages === "string") result[field] = [messages];
        else if (Array.isArray(messages)) result[field] = messages.filter((m): m is string => typeof m === "string");
    }
    return result;
}

function codeFromStatus(status: number): ApiErrorCode {
    if (status === 401) return ApiErrorCode.Unauthorized;
    if (status === 403) return ApiErrorCode.Forbidden;
    if (status === 404) return ApiErrorCode.NotFound;
    if (status === 409) return ApiErrorCode.Conflict;
    if (status === 422) return ApiErrorCode.Validation;
    if (status === 429) return ApiErrorCode.TooManyRequests;
    if (status === 504) return ApiErrorCode.Timeout;
    if (status === 502 || status === 503) return ApiErrorCode.BadGateway;
    if (status >= 500) return ApiErrorCode.Server;
    return ApiErrorCode.Unknown;
}

export class ApiException extends Error {
    readonly code: ApiErrorCode;
    readonly httpStatus: number | null;
    readonly fieldErrors: FieldErrors;

    constructor({ code, httpStatus = null, message, fieldErrors = {}, cause }: ApiExceptionInit) {
        super(message ?? code, { cause });
        this.name = "ApiException";
        this.code = code;
        this.httpStatus = httpStatus;
        this.fieldErrors = fieldErrors;
    }

    get messageKey(): ApiErrorMessageKey {
        return `errors.${this.code}`;
    }

    /** Lỗi đầu tiên của một field (dùng cho `Form.Item` của antd). */
    firstFieldError(field: string): string | undefined {
        return this.fieldErrors[field]?.[0];
    }

    static fromResponse(httpStatus: number, body: unknown): ApiException {
        const record = isRecord(body) ? body : {};
        const errorCode = typeof record.error_code === "string" ? record.error_code : undefined;

        return new ApiException({
            code: errorCode && KNOWN_CODES.has(errorCode) ? (errorCode as ApiErrorCode) : codeFromStatus(httpStatus),
            httpStatus,
            message: typeof record.message === "string" ? record.message : undefined,
            fieldErrors: normalizeFieldErrors(record.errors),
        });
    }

    static fromUnknown(error: unknown): ApiException {
        if (error instanceof ApiException) return error;

        const name = error instanceof Error ? error.name : "";
        const code = (error as { code?: unknown } | null)?.code;
        const isTimeout = name === "TimeoutError" || code === "ECONNABORTED" || code === "ETIMEDOUT";

        return new ApiException({
            code: isTimeout ? ApiErrorCode.Timeout : ApiErrorCode.Network,
            message: error instanceof Error ? error.message : undefined,
            cause: error,
        });
    }
}
