import { describe, expect, it } from "vitest";

import { DEFAULT_DEV_SITE, resolveSite, siteEnvSuffix, SITE_KEYS, type SiteResolverEnv } from "./registry";

/** Mặc định giống production: không fallback. */
const env = (overrides: Partial<SiteResolverEnv> = {}): SiteResolverEnv => ({
    enabledSites: undefined,
    siteHosts: () => undefined,
    fallbackSite: null,
    ...overrides,
});

describe("resolveSite", () => {
    it("domain production chính là site key nên khớp mà không cần env, bỏ qua port và hoa thường", () => {
        expect(resolveSite("taytrongbantay.com", env())).toBe("taytrongbantay.com");
        expect(resolveSite("QUIZ.taytrongbantay.com:443", env())).toBe("quiz.taytrongbantay.com");
    });

    it("subdomain *.localhost của từng site (cách chính để chọn site khi dev)", () => {
        expect(resolveSite("taytrongbantay.localhost:3000", env())).toBe("taytrongbantay.com");
        expect(resolveSite("quiz.localhost:3000", env())).toBe("quiz.taytrongbantay.com");
    });

    it("host không khớp site nào → fallbackSite (DEV_SITE khi dev), không có fallback → null", () => {
        expect(resolveSite("localhost:3000", env({ fallbackSite: DEFAULT_DEV_SITE }))).toBe("taytrongbantay.com");
        expect(resolveSite("192.168.1.10:3000", env({ fallbackSite: "quiz.taytrongbantay.com" }))).toBe(
            "quiz.taytrongbantay.com",
        );
        expect(resolveSite("localhost", env())).toBeNull();
        expect(resolveSite("localhost", env({ fallbackSite: "khong-ton-tai.com" }))).toBeNull();
    });

    it("subdomain của site vẫn thắng fallback", () => {
        expect(resolveSite("taytrongbantay.localhost", env({ fallbackSite: "quiz.taytrongbantay.com" }))).toBe(
            "taytrongbantay.com",
        );
    });

    it("SITE_HOSTS_<KEY> thay toàn bộ host mặc định của site đó", () => {
        const configured = env({
            siteHosts: (key) => (key === "quiz.taytrongbantay.com" ? ["quiz.staging.example"] : undefined),
        });
        expect(resolveSite("quiz.staging.example", configured)).toBe("quiz.taytrongbantay.com");
        expect(resolveSite("quiz.localhost", configured)).toBeNull();
    });

    it("host lạ hoặc site không bật trong container → null", () => {
        expect(resolveSite("evil.example", env())).toBeNull();
        expect(resolveSite(null, env())).toBeNull();
        const quizOnly = env({ enabledSites: ["quiz.taytrongbantay.com"], fallbackSite: DEFAULT_DEV_SITE });
        expect(resolveSite("taytrongbantay.com", quizOnly)).toBeNull();
        expect(resolveSite("localhost", quizOnly)).toBeNull();
        expect(resolveSite("quiz.localhost", quizOnly)).toBe("quiz.taytrongbantay.com");
    });
});

describe("siteEnvSuffix", () => {
    it("đổi domain thành hậu tố env hợp lệ", () => {
        expect(siteEnvSuffix("taytrongbantay.com")).toBe("TAYTRONGBANTAY_COM");
        expect(siteEnvSuffix("quiz.taytrongbantay.com")).toBe("QUIZ_TAYTRONGBANTAY_COM");
    });

    it("mỗi site có hậu tố env riêng", () => {
        expect(new Set(SITE_KEYS.map(siteEnvSuffix)).size).toBe(SITE_KEYS.length);
    });
});
