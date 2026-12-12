import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";

import { AuthShell } from "@/sites/quiz.taytrongbantay.com/features/account/components/auth-shell";
import { RegisterForm } from "@/sites/quiz.taytrongbantay.com/features/account/components/register-form";

export async function generateMetadata(): Promise<Metadata> {
    const t = await getTranslations("quiz.auth.register");
    return { title: t("meta.title") };
}

export default function RegisterPage() {
    return (
        <AuthShell formWidth="lg">
            <RegisterForm />
        </AuthShell>
    );
}
