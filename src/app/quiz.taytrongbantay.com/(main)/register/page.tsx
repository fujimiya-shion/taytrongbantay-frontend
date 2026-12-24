import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { Suspense } from "react";

import { PageSkeleton } from "@/sites/quiz.taytrongbantay.com/components/page-skeleton";
import { AuthShell } from "@/sites/quiz.taytrongbantay.com/features/account/components/auth-shell";
import { GuestOnly } from "@/sites/quiz.taytrongbantay.com/features/account/components/guest-only";
import { RegisterForm } from "@/sites/quiz.taytrongbantay.com/features/account/components/register-form";

export async function generateMetadata(): Promise<Metadata> {
    const t = await getTranslations("quiz.auth.register");
    return { title: t("meta.title") };
}

export default function RegisterPage() {
    return (
        <Suspense fallback={<PageSkeleton />}>
            <GuestOnly>
                <AuthShell formWidth="lg">
                    <RegisterForm />
                </AuthShell>
            </GuestOnly>
        </Suspense>
    );
}
