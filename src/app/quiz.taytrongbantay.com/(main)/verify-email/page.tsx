import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { Suspense } from "react";

import { PageContainer } from "@/sites/quiz.taytrongbantay.com/components/page-container";
import { PageSkeleton } from "@/sites/quiz.taytrongbantay.com/components/page-skeleton";
import { VerifyEmailFromLink } from "@/sites/quiz.taytrongbantay.com/features/account/components/verify-email-from-link";
import {
    toVerifyEmailStatus,
    VerifyEmailResult,
} from "@/sites/quiz.taytrongbantay.com/features/account/components/verify-email-result";

export async function generateMetadata(): Promise<Metadata> {
    const t = await getTranslations("quiz.auth.verifyEmail");
    return { title: t("meta.title") };
}

/**
 * - `?url=<link API đã ký>`: link trong email (backend `EMAIL_VERIFICATION_FRONTEND_URL`) → xác thực và hiện kết quả.
 * - `?status=sent|verified|expired|invalid|failed`: chỉ hiển thị (vd sau khi đăng ký, lối tắt dev).
 * searchParams là dữ liệu theo request nên đọc bên trong `<Suspense>`.
 */
export default function VerifyEmailPage({ searchParams }: PageProps<"/quiz.taytrongbantay.com/verify-email">) {
    return (
        <PageContainer width="narrow">
            <Suspense fallback={<PageSkeleton />}>
                <VerifyEmailStatus searchParams={searchParams} />
            </Suspense>
        </PageContainer>
    );
}

async function VerifyEmailStatus({ searchParams }: Pick<PageProps<"/quiz.taytrongbantay.com/verify-email">, "searchParams">) {
    const { status, url } = await searchParams;
    if (typeof url === "string") {
        return <VerifyEmailFromLink url={url} retryHref={`/verify-email?url=${encodeURIComponent(url)}`} />;
    }
    return <VerifyEmailResult status={toVerifyEmailStatus(status)} />;
}
