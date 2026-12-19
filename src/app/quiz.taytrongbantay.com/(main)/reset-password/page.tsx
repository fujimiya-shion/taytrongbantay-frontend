import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { Suspense } from "react";

import { PageContainer } from "@/sites/quiz.taytrongbantay.com/components/page-container";
import { PageSkeleton } from "@/sites/quiz.taytrongbantay.com/components/page-skeleton";
import { ResetPasswordForm } from "@/sites/quiz.taytrongbantay.com/features/account/components/reset-password-form";
import { parseResetPasswordParams } from "@/sites/quiz.taytrongbantay.com/features/account/lib/password-reset";

export async function generateMetadata(): Promise<Metadata> {
    const t = await getTranslations("quiz.auth.resetPassword");
    return { title: t("meta.title") };
}

/**
 * Link đặt lại mật khẩu từ email: `/reset-password?token=...&email=...&account_type=youth|mentor`.
 * `searchParams` là dữ liệu theo request nên đọc bên trong `<Suspense>`.
 */
export default function ResetPasswordPage({ searchParams }: PageProps<"/quiz.taytrongbantay.com/reset-password">) {
    return (
        <PageContainer width="narrow">
            <Suspense fallback={<PageSkeleton />}>
                <ResetPasswordContent searchParams={searchParams} />
            </Suspense>
        </PageContainer>
    );
}

async function ResetPasswordContent({ searchParams }: Pick<PageProps<"/quiz.taytrongbantay.com/reset-password">, "searchParams">) {
    const params = parseResetPasswordParams(await searchParams);
    return <ResetPasswordForm params={params} />;
}
