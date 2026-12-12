import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";

const withNextIntl = createNextIntlPlugin({
    requestConfig: "./src/i18n/request.ts",
});

const nextConfig: NextConfig = {
    experimental: {
        agentFeedback: true,
    },
    // Một image chạy được cho mọi môi trường: không dùng NEXT_PUBLIC_*, mọi cấu hình đọc lúc runtime.
    output: "standalone",
    poweredByHeader: false,
    // Dev: mỗi site mở bằng subdomain riêng (`quiz.localhost:3000`) → cho phép HMR / tài nguyên dev từ `*.localhost`.
    allowedDevOrigins: ["*.localhost"],
    // Proxy nhận nguyên initURL (origin = HOSTNAME:PORT server bind). Không bật thì NextURL đổi 127.0.0.1 → localhost,
    // origin lệch initURL → rewrite multi-site trong proxy.ts bị coi là rewrite ra ngoài và lặp vô hạn
    // khi chạy standalone với HOSTNAME=127.0.0.1 (cấu hình deploy staging).
    skipProxyUrlNormalize: true,
    cacheComponents: true,
    partialPrefetching: true,
    turbopack: {
        rules: {
            "*.css": {
                loaders: ["@tailwindcss/turbopack"],
                as: "*.css",
            },
        },
    },
};

export default withNextIntl(nextConfig);
