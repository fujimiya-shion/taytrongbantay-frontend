/** Envelope thành công của backend (App\Core\Trait\ApiBehavior::success). */
export interface ApiEnvelope<T = unknown> {
    success: true;
    code: number;
    message: string;
    data: T;
}

/** Lấy `data` trong envelope; trả `undefined` nếu body không đúng format. */
export function unwrapEnvelope(body: unknown): unknown {
    if (!body || typeof body !== "object" || Array.isArray(body)) return undefined;
    return (body as Partial<ApiEnvelope>).data;
}
