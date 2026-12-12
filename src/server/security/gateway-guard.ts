import { createHash, createHmac, randomBytes, timingSafeEqual } from "node:crypto";

/**
 * Guard token: `base64url(payload).base64url(hmac_sha256(payload))`, lưu trong cookie httpOnly.
 * Payload gắn với User-Agent (hash) và mang CSRF token; gateway đối chiếu header CSRF với payload.
 */

type GuardPayload = {
    v: 1;
    iat: number;
    exp: number;
    /** CSRF token, cũng nằm trong cookie JS đọc được. */
    csrf: string;
    /** Hash User-Agent: cookie copy sang client khác UA sẽ bị từ chối. */
    ua: string;
};

export type GuardFailureReason = "missing" | "malformed" | "bad_signature" | "expired" | "ua_mismatch";

export type GuardVerification =
    | { valid: true; payload: GuardPayload; shouldRefresh: boolean }
    | { valid: false; reason: GuardFailureReason };

export interface GuardOptions {
    secret: string;
    ttlSeconds: number;
    userAgent: string | null;
    now?: number;
}

const encode = (value: string) => Buffer.from(value, "utf8").toString("base64url");
const decode = (value: string) => Buffer.from(value, "base64url").toString("utf8");

function sign(encodedPayload: string, secret: string): string {
    return createHmac("sha256", secret).update(encodedPayload).digest("base64url");
}

function hashUserAgent(userAgent: string | null): string {
    return createHash("sha256")
        .update(userAgent ?? "")
        .digest("base64url")
        .slice(0, 22);
}

export function safeEqual(a: string, b: string): boolean {
    const left = Buffer.from(a, "utf8");
    const right = Buffer.from(b, "utf8");
    return left.length === right.length && timingSafeEqual(left, right);
}

export function issueGuard(options: GuardOptions & { csrf?: string }): { value: string; csrf: string } {
    const iat = Math.floor((options.now ?? Date.now()) / 1000);
    const csrf = options.csrf ?? randomBytes(24).toString("base64url");
    const payload: GuardPayload = { v: 1, iat, exp: iat + options.ttlSeconds, csrf, ua: hashUserAgent(options.userAgent) };
    const encoded = encode(JSON.stringify(payload));
    return { value: `${encoded}.${sign(encoded, options.secret)}`, csrf };
}

export function verifyGuard(value: string | undefined, options: GuardOptions): GuardVerification {
    if (!value) return { valid: false, reason: "missing" };

    const [encoded, signature, extra] = value.split(".");
    if (!encoded || !signature || extra !== undefined) return { valid: false, reason: "malformed" };
    if (!safeEqual(signature, sign(encoded, options.secret))) return { valid: false, reason: "bad_signature" };

    let payload: GuardPayload;
    try {
        payload = JSON.parse(decode(encoded)) as GuardPayload;
    } catch {
        return { valid: false, reason: "malformed" };
    }
    if (payload?.v !== 1 || typeof payload.exp !== "number" || typeof payload.csrf !== "string") {
        return { valid: false, reason: "malformed" };
    }

    const now = Math.floor((options.now ?? Date.now()) / 1000);
    if (payload.exp <= now || payload.iat > now + 60) return { valid: false, reason: "expired" };
    if (!safeEqual(payload.ua, hashUserAgent(options.userAgent))) return { valid: false, reason: "ua_mismatch" };

    // Làm mới khi đã dùng quá nửa thời hạn (sliding session cho người dùng đang hoạt động).
    return { valid: true, payload, shouldRefresh: payload.exp - now < options.ttlSeconds / 2 };
}
