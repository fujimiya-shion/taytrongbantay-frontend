"use client";

import type { ReactNode } from "react";

import { SiteProviders } from "@/shared/providers/site-providers";

import { mainTheme } from "./theme";

/** Provider của site taytrongbantay.com (theme antd riêng). Dùng trong `app/taytrongbantay.com/layout.tsx`. */
export function MainSiteProviders({ children }: { children: ReactNode }) {
    return <SiteProviders theme={mainTheme}>{children}</SiteProviders>;
}
