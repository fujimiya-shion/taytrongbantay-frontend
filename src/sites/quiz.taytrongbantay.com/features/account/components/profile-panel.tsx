"use client";

import { Button, Descriptions, Form, Input } from "antd";
import { useTranslations } from "next-intl";
import { useState } from "react";

import { useNotifier } from "@/shared/hooks/use-notifier";
import { PageHeader } from "@/sites/quiz.taytrongbantay.com/components/page-header";
import { Panel } from "@/sites/quiz.taytrongbantay.com/components/panel";

import { useAccountRules } from "../hooks/use-account-rules";
import { MOCK_PROFILE } from "../lib/mock-profile";
import { BirthDateInput } from "./birth-date-input";
import { ChurchPicker } from "./church-picker";

/**
 * Trang hồ sơ (#16) — UI với DỮ LIỆU GIẢ: xem / sửa thông tin (trừ email, vai trò) + đổi mật khẩu.
 * Khi nối API: hồ sơ lấy ở Server Component, truyền `Serialized<Profile>` xuống; lưu / đổi mật khẩu qua store.
 */
export function ProfilePanel() {
    const t = useTranslations("quiz.profile");
    const tAuth = useTranslations("quiz.auth");
    const tStates = useTranslations("quiz.states");
    const rules = useAccountRules();
    const notifier = useNotifier();
    // Bật / tắt chế độ sửa: state UI cục bộ.
    const [editing, setEditing] = useState(false);
    const profile = MOCK_PROFILE;

    const comingSoon = () => notifier.info(tStates("comingSoon"));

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
                            initialValues={profile}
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
                                { key: "fullName", label: tAuth("fields.fullName"), children: profile.fullName },
                                { key: "email", label: tAuth("fields.email"), children: profile.email },
                                { key: "accountType", label: t("info.accountType"), children: tAuth(`accountType.${profile.accountType}`) },
                                { key: "church", label: tAuth("fields.church"), children: profile.churchName },
                                { key: "birthDate", label: tAuth("fields.birthDate"), children: profile.birthDate },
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
