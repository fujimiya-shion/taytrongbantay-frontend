import type { QueryParams } from "./http-client";

/** Ghi query vào URLSearchParams. Mảng theo kiểu Laravel: `ids[]=1&ids[]=2`. Bỏ qua null/undefined. */
export function appendQuery(target: URLSearchParams, query?: QueryParams): URLSearchParams {
    if (!query) return target;
    for (const [key, value] of Object.entries(query)) {
        if (value === undefined || value === null) continue;
        if (Array.isArray(value)) {
            for (const item of value) target.append(`${key}[]`, String(item));
        } else {
            target.append(key, String(value));
        }
    }
    return target;
}

export function normalizePath(path: string): string {
    return path.startsWith("/") ? path : `/${path}`;
}

export function isFormData(body: unknown): body is FormData {
    return typeof FormData !== "undefined" && body instanceof FormData;
}

export function hasBody(body: unknown): boolean {
    return body !== undefined && body !== null;
}

export function isJsonContentType(contentType: string | null | undefined): boolean {
    return !!contentType && /\bjson\b/i.test(contentType);
}
