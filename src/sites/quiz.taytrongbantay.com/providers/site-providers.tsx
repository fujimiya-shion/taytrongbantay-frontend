"use client";

import type { ReactNode } from "react";

import { SiteProviders } from "@/shared/providers/site-providers";

import { quizTheme } from "./theme";

/** Provider của site quiz.taytrongbantay.com (theme antd riêng). Dùng trong `app/quiz.taytrongbantay.com/layout.tsx`. */
export function QuizSiteProviders({ children }: { children: ReactNode }) {
    return <SiteProviders theme={quizTheme}>{children}</SiteProviders>;
}
