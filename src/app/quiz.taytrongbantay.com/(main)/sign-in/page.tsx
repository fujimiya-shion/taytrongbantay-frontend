import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";

import { AuthShell } from "@/sites/quiz.taytrongbantay.com/features/account/components/auth-shell";
import { SignInForm } from "@/sites/quiz.taytrongbantay.com/features/account/components/sign-in-form";

export async function generateMetadata(): Promise<Metadata> {
    const t = await getTranslations("quiz.auth.signIn");
    return { title: t("meta.title") };
}

export default function SignInPage() {
    return (
        <AuthShell formWidth="md">
            <SignInForm />
        </AuthShell>
    );
}
