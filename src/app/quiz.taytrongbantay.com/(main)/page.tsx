import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";

import { HomeContent } from "@/sites/quiz.taytrongbantay.com/features/home/components/home-content";

export async function generateMetadata(): Promise<Metadata> {
    const t = await getTranslations("quiz.home");
    return { title: t("meta.title") };
}

export default function HomePage() {
    return <HomeContent />;
}
