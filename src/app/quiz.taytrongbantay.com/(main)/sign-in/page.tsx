import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { Suspense } from "react";

import { PageSkeleton } from "@/sites/quiz.taytrongbantay.com/components/page-skeleton";
import { AuthShell } from "@/sites/quiz.taytrongbantay.com/features/account/components/auth-shell";
import { GuestOnly } from "@/sites/quiz.taytrongbantay.com/features/account/components/guest-only";
import { SignInForm } from "@/sites/quiz.taytrongbantay.com/features/account/components/sign-in-form";

export async function generateMetadata(): Promise<Metadata> {
    const t = await getTranslations("quiz.auth.signIn");
    return { title: t("meta.title") };
}

export default function SignInPage() {
    return (
        <Suspense fallback={<PageSkeleton />}>
            <GuestOnly>
                <AuthShell formWidth="md">
                    <SignInForm />
                </AuthShell>
            </GuestOnly>
        </Suspense>
    );
}
