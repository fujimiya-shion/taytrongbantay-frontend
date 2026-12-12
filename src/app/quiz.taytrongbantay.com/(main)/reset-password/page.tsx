import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";

import { PageContainer } from "@/sites/quiz.taytrongbantay.com/components/page-container";
import { ResetPasswordForm } from "@/sites/quiz.taytrongbantay.com/features/account/components/reset-password-form";

export async function generateMetadata(): Promise<Metadata> {
    const t = await getTranslations("quiz.auth.resetPassword");
    return { title: t("meta.title") };
}

export default function ResetPasswordPage() {
    return (
        <PageContainer width="narrow">
            <ResetPasswordForm />
        </PageContainer>
    );
}
