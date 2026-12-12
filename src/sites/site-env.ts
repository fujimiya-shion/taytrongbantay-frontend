import { serverEnv } from "@/server/config/server-env";

import { DEFAULT_DEV_SITE, siteEnvSuffix, type SiteResolverEnv } from "./registry";

/**
 * Env cho `resolveSite`, đọc lúc runtime:
 * - `SITES`: site container này phục vụ;
 * - `SITE_HOSTS_<KEY>`: host của site (`siteEnvSuffix`), thay `defaultHosts`;
 * - dev: host không khớp site nào (`localhost`, IP LAN…) → `DEV_SITE`, mặc định `DEFAULT_DEV_SITE`.
 *   Cách chính để chọn site ở local là subdomain `<site>.localhost`; production không có fallback.
 */
export function siteResolverEnv(): SiteResolverEnv {
    return {
        enabledSites: serverEnv.enabledSites,
        siteHosts: (key) => serverEnv.list(`SITE_HOSTS_${siteEnvSuffix(key)}`),
        fallbackSite: serverEnv.isProduction ? null : (serverEnv.devSite ?? DEFAULT_DEV_SITE),
    };
}
