/**
 * Kiểu của `sites/<domain>/site.config.ts`. File config của site phải THUẦN dữ liệu (không import React/antd/CSS)
 * vì proxy.ts đọc nó qua registry trên mọi request. Theme/provider nằm ở `providers/`, trang 404 riêng ở `features/`.
 */
export interface SiteConfig<K extends string = string, N extends string = string> {
    /** Site key = domain production; trùng tên thư mục `sites/<key>/` và `app/<key>/`. */
    key: K;
    /**
     * Host dùng khi không đặt env `SITE_HOSTS_<KEY>`: chính domain (production) + subdomain `*.localhost` cho dev.
     * Môi trường có domain khác (staging) đặt `SITE_HOSTS_<KEY>` để thay toàn bộ danh sách này.
     */
    defaultHosts: readonly string[];
    /** Namespace gốc chứa message của site (`useTranslations("<ns>.home")`). */
    messagesNamespace: N;
}

/** Giữ nguyên kiểu literal của key/namespace để suy ra `SiteKey` và key message. */
export function defineSite<const K extends string, const N extends string>(config: SiteConfig<K, N>): SiteConfig<K, N> {
    return config;
}
