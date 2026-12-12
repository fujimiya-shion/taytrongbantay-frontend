import { Steps } from "antd";
import { useTranslations } from "next-intl";

import { CheckIcon } from "@/sites/quiz.taytrongbantay.com/components/icons";
import { LinkButton } from "@/sites/quiz.taytrongbantay.com/components/link-button";

import { AuthCard } from "./auth-card";

/** Màn "Chờ duyệt" sau khi gửi đăng ký (#12): các bước xác thực email → Admin duyệt → đăng nhập. */
export function RegisterPending() {
    const t = useTranslations("quiz.auth.pending");

    return (
        <AuthCard title={t("title")} description={t("description")}>
            <div className="mb-6 flex justify-center">
                <span className="inline-flex size-16 -rotate-6 items-center justify-center rounded-full border-2 border-ink bg-success text-4xl text-white shadow-hard">
                    <CheckIcon />
                </span>
            </div>
            <Steps
                orientation="vertical"
                current={0}
                items={[
                    { title: t("steps.verify"), content: t("steps.verifyHint") },
                    { title: t("steps.approve"), content: t("steps.approveHint") },
                    { title: t("steps.signIn"), content: t("steps.signInHint") },
                ]}
            />
            <div className="mt-6 text-center">
                <LinkButton href="/" variant="secondary">
                    {t("home")}
                </LinkButton>
            </div>
        </AuthCard>
    );
}
