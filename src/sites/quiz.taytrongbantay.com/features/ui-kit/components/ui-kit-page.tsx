"use client";

import { Button, Input } from "antd";
import { useTranslations } from "next-intl";
import type { ReactNode } from "react";

import { AccountAvatar } from "@/sites/quiz.taytrongbantay.com/components/account-avatar";
import { EmptyState } from "@/sites/quiz.taytrongbantay.com/components/empty-state";
import { ErrorState } from "@/sites/quiz.taytrongbantay.com/components/error-state";
import { Highlight } from "@/sites/quiz.taytrongbantay.com/components/highlight";
import { FeedbackBadge } from "@/sites/quiz.taytrongbantay.com/components/feedback-badge";
import { UserMenu } from "@/sites/quiz.taytrongbantay.com/components/layout/user-menu";
import { LinkButton } from "@/sites/quiz.taytrongbantay.com/components/link-button";
import { Logo } from "@/sites/quiz.taytrongbantay.com/components/logo";
import { Panel, type PanelTone } from "@/sites/quiz.taytrongbantay.com/components/panel";
import { Pill } from "@/sites/quiz.taytrongbantay.com/components/pill";
import { PageHeader } from "@/sites/quiz.taytrongbantay.com/components/page-header";
import { PageSkeleton } from "@/sites/quiz.taytrongbantay.com/components/page-skeleton";
import { SelectField } from "@/sites/quiz.taytrongbantay.com/components/select-field";
import { quizColors } from "@/sites/quiz.taytrongbantay.com/providers/design-tokens";

const PANEL_TONES: PanelTone[] = ["surface", "accent", "accentSoft", "brandSoft", "secondary", "secondarySoft", "successSoft"];

function Section({ title, children }: { title: string; children: ReactNode }) {
    return (
        <Panel as="section" className="flex flex-col gap-5 p-5 sm:p-7">
            <h2 className="font-display text-2xl font-extrabold">{title}</h2>
            {children}
        </Panel>
    );
}

/** Trang xem nhanh token + component của site quiz (chỉ môi trường dev — route `/_ui`). */
export function UiKitPage() {
    const t = useTranslations("quiz.uiKit");

    return (
        <>
            <PageHeader title={t("title")} description={t("description")} />
            <div className="flex flex-col gap-6">
                <Section title={t("sections.colors")}>
                    <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                        {Object.entries(quizColors).map(([name, value]) => (
                            <li key={name} className="overflow-hidden rounded-card border-2 border-ink">
                                <span className="block h-14 border-b-2 border-ink" style={{ background: value }} />
                                <span className="flex flex-col p-2 text-sm">
                                    <code className="font-semibold">{name}</code>
                                    <code className="text-muted">{value}</code>
                                </span>
                            </li>
                        ))}
                    </ul>
                </Section>

                <Section title={t("sections.typography")}>
                    <p className="font-display text-5xl font-extrabold text-ink">{t("samples.display")}</p>
                    <p className="font-display text-3xl font-extrabold text-ink">{t("samples.heading")}</p>
                    <p className="text-base text-ink">{t("samples.body")}</p>
                    <p className="text-sm text-muted">{t("samples.muted")}</p>
                </Section>

                <Section title={t("sections.buttons")}>
                    <div className="flex flex-wrap gap-4">
                        <Button type="primary">{t("samples.primary")}</Button>
                        <Button>{t("samples.default")}</Button>
                        <Button type="text">{t("samples.text")}</Button>
                        <Button danger>{t("samples.danger")}</Button>
                        <Button type="primary" disabled>
                            {t("samples.disabled")}
                        </Button>
                    </div>
                </Section>

                <Section title={t("sections.linkButtons")}>
                    <div className="flex flex-wrap gap-4">
                        <LinkButton href="/_ui">{t("samples.primary")}</LinkButton>
                        <LinkButton href="/_ui" variant="secondary">
                            {t("samples.default")}
                        </LinkButton>
                        <LinkButton href="/_ui" variant="dark">
                            {t("samples.dark")}
                        </LinkButton>
                        <LinkButton href="/_ui" variant="accent">
                            {t("samples.accent")}
                        </LinkButton>
                        <LinkButton href="/_ui/game" variant="ghost">
                            {t("samples.openGameLayout")}
                        </LinkButton>
                    </div>
                </Section>

                <Section title={t("sections.headings")}>
                    <p className="font-display text-5xl leading-tight font-extrabold">
                        {t.rich("samples.headingRich", {
                            mark: (chunks) => <Highlight>{chunks}</Highlight>,
                            color: (chunks) => <Highlight variant="color">{chunks}</Highlight>,
                        })}
                    </p>
                </Section>

                <Section title={t("sections.pills")}>
                    <div className="flex flex-wrap gap-3">
                        {(["accent", "surface", "brandSoft", "secondarySoft", "successSoft", "ink"] as const).map((tone) => (
                            <Pill key={tone} tone={tone}>
                                {t("samples.pill")}
                            </Pill>
                        ))}
                    </div>
                </Section>

                <Section title={t("sections.panels")}>
                    <ul className="grid gap-5 sm:grid-cols-3 lg:grid-cols-4">
                        {PANEL_TONES.map((tone) => (
                            <Panel key={tone} as="li" tone={tone} className="p-5 font-semibold">
                                {t("samples.panel", { tone })}
                            </Panel>
                        ))}
                    </ul>
                </Section>

                <Section title={t("sections.forms")}>
                    <div className="grid gap-3 sm:grid-cols-2">
                        <Input aria-label={t("samples.input")} placeholder={t("samples.input")} />
                        <SelectField
                            label={t("samples.select")}
                            defaultValue="1"
                            options={[
                                { value: "1", label: t("samples.selectOption", { number: 1 }) },
                                { value: "2", label: t("samples.selectOption", { number: 2 }) },
                            ]}
                        />
                    </div>
                </Section>

                <Section title={t("sections.feedback")}>
                    <div className="flex flex-wrap items-center gap-3">
                        <FeedbackBadge correct />
                        <FeedbackBadge correct={false} />
                        <FeedbackBadge correct size="lg" />
                    </div>
                </Section>

                <Section title={t("sections.logo")}>
                    <div className="flex flex-wrap items-end gap-6">
                        <Logo size="sm" />
                        <Logo size="md" withTagline />
                        <Logo size="lg" />
                    </div>
                </Section>

                <Section title={t("sections.avatars")}>
                    <div className="flex flex-wrap items-end gap-4">
                        <AccountAvatar name={t("samples.userName")} url={null} size="sm" />
                        <AccountAvatar name={t("samples.userName")} url={null} size="md" />
                        <AccountAvatar name={t("samples.userName")} url={null} size="lg" />
                    </div>
                </Section>

                <Section title={t("sections.userMenu")}>
                    <div>
                        <UserMenu user={{ fullName: t("samples.userName"), avatarUrl: null }} />
                    </div>
                </Section>

                <Section title={t("sections.states")}>
                    <EmptyState />
                    <ErrorState onRetry={() => undefined} />
                    <PageSkeleton />
                </Section>
            </div>
        </>
    );
}
