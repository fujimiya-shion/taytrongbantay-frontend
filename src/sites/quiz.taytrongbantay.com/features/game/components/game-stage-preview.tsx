import { useTranslations } from "next-intl";

import { FeedbackBadge } from "@/sites/quiz.taytrongbantay.com/components/feedback-badge";

/** Khung minh họa cho layout game (dev) — game shell thật thuộc #24. */
export function GameStagePreview() {
    const t = useTranslations("quiz.game.preview");

    return (
        <div className="flex h-full flex-col items-center justify-center gap-6 p-6 text-center">
            <div className="flex aspect-video w-full max-w-4xl items-center justify-center rounded-panel border-2 border-dashed border-white/60">
                <div className="flex flex-col items-center gap-3">
                    <h1 className="font-display text-3xl font-extrabold sm:text-5xl">{t("title")}</h1>
                    <p className="text-white/80">{t("description")}</p>
                </div>
            </div>
            <div className="flex gap-4">
                <FeedbackBadge correct size="lg" />
                <FeedbackBadge correct={false} size="lg" />
            </div>
        </div>
    );
}
