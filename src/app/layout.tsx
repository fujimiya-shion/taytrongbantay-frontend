import { AntdRegistry } from "@/shared/providers/antd-registry";
import type { Metadata } from "next";
import { NextIntlClientProvider } from "next-intl";
import { getLocale, getTranslations } from "next-intl/server";

import "./globals.css";

export async function generateMetadata(): Promise<Metadata> {
    const t = await getTranslations("common");
    return {
        title: { default: t("app.name"), template: `%s | ${t("app.name")}` },
        description: t("app.description"),
    };
}

/** Root layout dùng chung mọi site. Theme/provider riêng của từng site nằm ở `app/<site>/layout.tsx`. */
export default async function RootLayout({ children }: LayoutProps<"/">) {
    const locale = await getLocale();

    return (
        <html lang={locale} className="h-full antialiased">
            <body className="min-h-full">
                <AntdRegistry layer>
                    <NextIntlClientProvider>{children}</NextIntlClientProvider>
                </AntdRegistry>
            </body>
        </html>
    );
}
