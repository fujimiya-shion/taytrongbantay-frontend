import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";

import { PageContainer } from "@/sites/quiz.taytrongbantay.com/components/page-container";
import { ForgotPasswordForm } from "@/sites/quiz.taytrongbantay.com/features/account/components/forgot-password-form";

export async function generateMetadata(): Promise<Metadata> {
    const t = await getTranslations("quiz.auth.forgotPassword");
    return { title: t("meta.title") };
}

export default function ForgotPasswordPage() {
    return (
        <PageContainer width="narrow">
            <ForgotPasswordForm />
        </PageContainer>
    );
}
