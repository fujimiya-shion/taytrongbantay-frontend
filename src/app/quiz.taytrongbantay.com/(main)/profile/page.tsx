import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";

import { PageContainer } from "@/sites/quiz.taytrongbantay.com/components/page-container";
import { ProfilePanel } from "@/sites/quiz.taytrongbantay.com/features/account/components/profile-panel";

export async function generateMetadata(): Promise<Metadata> {
    const t = await getTranslations("quiz.profile");
    return { title: t("meta.title") };
}

export default function ProfilePage() {
    return (
        <PageContainer width="default">
            <ProfilePanel />
        </PageContainer>
    );
}
