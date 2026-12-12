import { getRequestConfig } from "next-intl/server";

import { DEFAULT_LOCALE, DEFAULT_TIME_ZONE } from "@/lib/i18n/config";

/**
 * Chưa có chọn ngôn ngữ: luôn dùng DEFAULT_LOCALE.
 * KHÔNG đọc `requestLocale`/cookies ở đây khi chưa cần — sẽ làm mọi trang thành dynamic (cacheComponents).
 */
export default getRequestConfig(async () => {
    const locale = DEFAULT_LOCALE;
    return {
        locale,
        timeZone: DEFAULT_TIME_ZONE,
        messages: (await import(`./messages/${locale}`)).default,
    };
});
