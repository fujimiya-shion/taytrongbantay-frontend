import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";

import { GameStagePreview } from "@/sites/quiz.taytrongbantay.com/features/game/components/game-stage-preview";

export async function generateMetadata(): Promise<Metadata> {
    const t = await getTranslations("quiz.game.preview");
    return { title: t("meta.title"), robots: { index: false } };
}

/** `/_ui/game` — xem layout game (chỉ khi `next dev`). */
export default function GameLayoutPreviewRoute() {
    if (process.env.NODE_ENV !== "development") notFound();
    return <GameStagePreview />;
}
