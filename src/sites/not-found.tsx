import type { ComponentType } from "react";

import { QuizNotFoundPage } from "@/sites/quiz.taytrongbantay.com/features/not-found/components/quiz-not-found-page";
import { LostLambPage } from "@/sites/taytrongbantay.com/features/not-found/components/lost-lamb-page";

import type { SiteKey } from "./registry";

/** Giao diện 404 riêng theo site. Site không có ở đây dùng `GenericNotFound`. */
export const SITE_NOT_FOUND: Partial<Record<SiteKey, ComponentType>> = {
    "taytrongbantay.com": LostLambPage,
    "quiz.taytrongbantay.com": QuizNotFoundPage,
};
