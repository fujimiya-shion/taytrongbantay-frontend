import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";

import { PageContainer } from "@/sites/quiz.taytrongbantay.com/components/page-container";
import { UiKitPage } from "@/sites/quiz.taytrongbantay.com/features/ui-kit/components/ui-kit-page";

export async function generateMetadata(): Promise<Metadata> {
    const t = await getTranslations("quiz.uiKit");
    return { title: t("meta.title"), robots: { index: false } };
}

/** `/_ui` (thư mục `%5Fui` — `_ui` là private folder của App Router). Chỉ có khi `next dev`; bản build → 404. */
export default function UiKitRoute() {
    if (process.env.NODE_ENV !== "development") notFound();

    return (
        <PageContainer width="wide">
            <UiKitPage />
        </PageContainer>
    );
}
