"use client";

import { Button, Descriptions, Form, Input } from "antd";
import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";

import { dmyDate } from "@/lib/mapping/transformers";
import { useNotifier } from "@/shared/hooks/use-notifier";
import { ErrorState } from "@/sites/quiz.taytrongbantay.com/components/error-state";
import { PageSkeleton } from "@/sites/quiz.taytrongbantay.com/components/page-skeleton";
import { PageHeader } from "@/sites/quiz.taytrongbantay.com/components/page-header";
import { Panel } from "@/sites/quiz.taytrongbantay.com/components/panel";

import { useAccountRules } from "../hooks/use-account-rules";
import { useProfileStore } from "../stores/profile.store";
import { BirthDateInput } from "./birth-date-input";
import { ChurchPicker } from "./church-picker";

/**
 * Trang hồ sơ (#16): xem / sửa thông tin (trừ email, vai trò) + đổi mật khẩu.
 * Dữ liệu qua `useProfileStore` → `IAccountRepository` (mock hoặc API theo `ioc/data-sources.ts`); lưu / đổi mật khẩu chưa nối API.
 */
export function ProfilePanel() {
    const t = useTranslations("quiz.profile");
    const tAuth = useTranslations("quiz.auth");
    const tStates = useTranslations("quiz.states");
    const rules = useAccountRules();
    const notifier = useNotifier();
    // Bật / tắt chế độ sửa: state UI cục bộ.
    const [editing, setEditing] = useState(false);
    const { account, church, error, load, reset } = useProfileStore();

    useEffect(() => {
        void load();
        return reset;
    }, [load, reset]);

    const comingSoon = () => notifier.info(tStates("comingSoon"));

    if (error) return <ErrorState onRetry={() => void load()} />;
    if (!account) return <PageSkeleton />;

    const formValues = {
        email: account.email,
        fullName: account.fullName,
        church: { churchId: account.churchId, churchOther: account.churchOther },
        birthDate: account.birthDate ? String(dmyDate.toPlain(account.birthDate)) : "",
    };
    const churchName = church?.name ?? account.churchOther ?? "";

    return (
        <>
            <PageHeader title={t("title")} description={t("description")} />
            <div className="flex flex-col gap-6">
                <Panel as="section" className="p-6 sm:p-8">
                    <div className="mb-5 flex items-center justify-between gap-3">
                        <h2 className="font-display text-2xl font-extrabold">{t("info.title")}</h2>
                        {!editing && <Button onClick={() => setEditing(true)}>{t("info.edit")}</Button>}
                    </div>
                    {editing ? (
                        <Form
                            layout="vertical"
                            requiredMark={false}
                            initialValues={formValues}
                            onFinish={() => {
                                comingSoon();
                                setEditing(false);
                            }}
                        >
                            <Form.Item name="email" label={tAuth("fields.email")} extra={t("info.emailLocked")}>
                                <Input disabled />
                            </Form.Item>
                            <Form.Item name="fullName" label={tAuth("fields.fullName")} rules={rules.fullName}>
                                <Input autoComplete="name" />
                            </Form.Item>
                            <Form.Item name="church" label={tAuth("fields.church")} rules={rules.church}>
                                <ChurchPicker />
                            </Form.Item>
                            <Form.Item name="birthDate" label={tAuth("fields.birthDate")} rules={rules.birthDate}>
                                <BirthDateInput />
                            </Form.Item>
                            <div className="flex flex-wrap justify-end gap-2">
                                <Button onClick={() => setEditing(false)}>{t("info.cancel")}</Button>
                                <Button type="primary" htmlType="submit">
                                    {t("info.save")}
                                </Button>
                            </div>
                        </Form>
                    ) : (
                        <Descriptions
                            column={1}
                            items={[
                                { key: "fullName", label: tAuth("fields.fullName"), children: account.fullName },
                                { key: "email", label: tAuth("fields.email"), children: account.email },
                                { key: "accountType", label: t("info.accountType"), children: tAuth(`accountType.${account.accountType}`) },
                                { key: "church", label: tAuth("fields.church"), children: churchName },
                                { key: "birthDate", label: tAuth("fields.birthDate"), children: formValues.birthDate },
                            ]}
                        />
                    )}
                </Panel>

                <Panel as="section" className="p-6 sm:p-8">
                    <h2 className="mb-5 font-display text-2xl font-extrabold">{t("password.title")}</h2>
                    <Form layout="vertical" requiredMark={false} onFinish={comingSoon} className="max-w-md">
                        <Form.Item name="currentPassword" label={tAuth("fields.currentPassword")} rules={[rules.password[0]]}>
                            <Input.Password autoComplete="current-password" />
                        </Form.Item>
                        <Form.Item name="password" label={tAuth("fields.newPassword")} rules={rules.password}>
                            <Input.Password autoComplete="new-password" />
                        </Form.Item>
                        <Form.Item
                            name="passwordConfirmation"
                            label={tAuth("fields.passwordConfirmation")}
                            dependencies={["password"]}
                            rules={rules.passwordConfirmation("password")}
                        >
                            <Input.Password autoComplete="new-password" />
                        </Form.Item>
                        <Button type="primary" htmlType="submit">
                            {t("password.submit")}
                        </Button>
                    </Form>
                </Panel>
            </div>
        </>
    );
}
