import { useTranslations } from "next-intl";
import type { ReactNode } from "react";

import { CheckIcon } from "@/sites/quiz.taytrongbantay.com/components/icons";
import { PageContainer } from "@/sites/quiz.taytrongbantay.com/components/page-container";
import { Panel } from "@/sites/quiz.taytrongbantay.com/components/panel";
import { Pill } from "@/sites/quiz.taytrongbantay.com/components/pill";

const POINTS = ["score", "rooms", "privacy"] as const;

const FORM_WIDTHS = { md: "lg:grid-cols-[minmax(0,1fr)_minmax(0,30rem)]", lg: "lg:grid-cols-[minmax(0,1fr)_minmax(0,40rem)]" } as const;

/**
 * Khung trang đăng ký / đăng nhập: màn hình lớn chia 2 cột (khối giới thiệu màu vàng bên trái + form), điện thoại chỉ có form.
 * Khối giới thiệu chỉ để trang trí — form vẫn là nội dung chính (h1 nằm trong form).
 */
export function AuthShell({ children, formWidth = "md" }: { children: ReactNode; formWidth?: keyof typeof FORM_WIDTHS }) {
    const t = useTranslations("quiz.auth.aside");

    return (
        <PageContainer width="wide">
            <div className={`grid items-start gap-10 ${FORM_WIDTHS[formWidth]} lg:gap-14`}>
                <div className="sticky top-28 hidden lg:block">
                    <Panel as="aside" tone="accent" shadow="lg" className="relative -rotate-1 p-10">
                        <span aria-hidden className="absolute -top-5 -right-5 size-14 rotate-12 rounded-control border-2 border-ink bg-brand" />
                        <div className="flex flex-col gap-5">
                            <Pill tone="surface">{t("badge")}</Pill>
                            <h2 className="font-display text-4xl leading-[1.05] font-extrabold">{t("title")}</h2>
                            <p className="text-lg">{t("description")}</p>
                            <ul className="mt-2 flex flex-col gap-3">
                                {POINTS.map((point) => (
                                    <li key={point} className="flex items-center gap-3 rounded-card border-2 border-ink bg-surface p-3 font-semibold">
                                        <span className="inline-flex size-8 shrink-0 items-center justify-center rounded-full bg-success text-white">
                                            <CheckIcon />
                                        </span>
                                        {t(`points.${point}`)}
                                    </li>
                                ))}
                            </ul>
                        </div>
                    </Panel>
                </div>
                <div className="mx-auto w-full max-w-xl lg:max-w-none">{children}</div>
            </div>
        </PageContainer>
    );
}
