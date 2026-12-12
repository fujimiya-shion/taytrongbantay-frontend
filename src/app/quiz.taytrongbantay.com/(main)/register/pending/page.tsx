import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";

import { PageContainer } from "@/sites/quiz.taytrongbantay.com/components/page-container";
import { RegisterPending } from "@/sites/quiz.taytrongbantay.com/features/account/components/register-pending";

export async function generateMetadata(): Promise<Metadata> {
    const t = await getTranslations("quiz.auth.pending");
    return { title: t("meta.title") };
}

export default function RegisterPendingPage() {
    return (
        <PageContainer width="narrow">
            <RegisterPending />
        </PageContainer>
    );
}
