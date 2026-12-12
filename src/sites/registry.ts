import { quizSite } from "./quiz.taytrongbantay.com/site.config";
import type { SiteConfig } from "./site-config";
import { mainSite } from "./taytrongbantay.com/site.config";

/**
 * Danh sách site (domain) repo này phục vụ, ghép từ `sites/<domain>/site.config.ts`.
 * File này phải thuần (không import antd/React) vì được proxy.ts dùng.
 *
 * Thêm site mới: xem skill `.claude/skills/add-site` và README mục "Multi-site".
 */
export const SITES = [mainSite, quizSite] as const;

export type SiteKey = (typeof SITES)[number]["key"];

export const SITE_KEYS: readonly SiteKey[] = SITES.map((site) => site.key);

export const SITE_DEFINITIONS = Object.fromEntries(SITES.map((site) => [site.key, site])) as Readonly<
    Record<SiteKey, SiteConfig<SiteKey>>
>;

/**
 * Dev: host không khớp site nào (`localhost`, `127.0.0.1`, IP LAN…) → site này, trừ khi đặt env `DEV_SITE`.
 * Production không có fallback: host lạ → trang 404 (`UNKNOWN_HOST_NOT_FOUND_SITE`), không phục vụ site nào.
 */
export const DEFAULT_DEV_SITE: SiteKey = "taytrongbantay.com";

/**
 * Production: host không khớp site nào (vd `localhost`, IP, domain lạ trỏ vào server) KHÔNG được phục vụ site nào,
 * chỉ hiện trang 404 có giao diện của site này (status vẫn 404) thay vì body rỗng.
 */
export const UNKNOWN_HOST_NOT_FOUND_SITE: SiteKey = "taytrongbantay.com";

/** Đường dẫn nội bộ không khớp route nào: proxy rewrite host lạ tới đây để Next render `app/not-found.tsx`. */
export const UNKNOWN_HOST_PATH = "/__unknown-host";

/**
 * Hậu tố env của một site: domain viết hoa, ký tự không phải chữ/số → `_`.
 * `quiz.taytrongbantay.com` → `QUIZ_TAYTRONGBANTAY_COM` (env `SITE_HOSTS_QUIZ_TAYTRONGBANTAY_COM`).
 */
export function siteEnvSuffix(siteKey: string): string {
    return siteKey.toUpperCase().replace(/[^A-Z0-9]+/g, "_");
}

/** Header proxy.ts gắn vào request đã rewrite: site key của request (đọc bằng `headers()` ở Server Component). */
export const SITE_HEADER = "x-ttbt-site";

/** Tên không được dùng làm site key vì trùng route dùng chung ở gốc `app/`. */
export const RESERVED_SEGMENTS = ["api", "healthz", "_next"] as const;

export interface SiteResolverEnv {
    enabledSites: string[] | undefined;
    siteHosts(key: string): string[] | undefined;
    /** Site cho host không khớp site nào. `null` = không fallback (production). */
    fallbackSite: string | null;
}

export function stripPort(host: string): string {
    return host
        .trim()
        .toLowerCase()
        .replace(/:\d+$/, "");
}

export function isSiteKey(value: string | null | undefined): value is SiteKey {
    return SITE_KEYS.some((key) => key === value);
}

/**
 * Host → site key: host khai báo của site (`SITE_HOSTS_<KEY>` hoặc `defaultHosts`), không khớp thì `fallbackSite` (dev).
 * `null` khi không xác định được site hoặc site không được bật trong container này (`SITES`).
 */
export function resolveSite(host: string | null, env: SiteResolverEnv): SiteKey | null {
    if (!host) return null;
    const hostname = stripPort(host);
    const enabled = (key: SiteKey) => !env.enabledSites || env.enabledSites.includes(key);

    for (const key of SITE_KEYS) {
        const hosts = env.siteHosts(key) ?? SITE_DEFINITIONS[key].defaultHosts;
        if (hosts.includes(hostname)) return enabled(key) ? key : null;
    }
    return isSiteKey(env.fallbackSite) && enabled(env.fallbackSite) ? env.fallbackSite : null;
}
