"use client";

import { App, ConfigProvider, type ThemeConfig } from "antd";
import { useLocale } from "next-intl";
import type { ReactNode } from "react";

import { ANTD_LOCALES } from "@/lib/i18n/antd-locale";

/**
 * Provider antd dùng chung: theme + locale antd, và `App` (cho message/notification/modal theo context).
 * Mỗi site bọc lại trong `sites/<domain>/providers/site-providers.tsx` với theme của mình — theme (có thể chứa function)
 * không truyền được từ Server Component nên không nhận qua props của layout.
 */
export function SiteProviders({ theme, children }: { theme: ThemeConfig; children: ReactNode }) {
    const locale = useLocale();

    return (
        <ConfigProvider theme={theme} locale={ANTD_LOCALES[locale]}>
            <App>{children}</App>
        </ConfigProvider>
    );
}
