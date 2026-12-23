"use client";

import { Alert, Button, Descriptions, Form, Input, Result } from "antd";
import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";

import { ApiErrorCode } from "@/lib/http/api-exception";
import { dmyDate } from "@/lib/mapping/transformers";
import { useNotifier } from "@/shared/hooks/use-notifier";
import { ErrorState } from "@/sites/quiz.taytrongbantay.com/components/error-state";
import { LinkButton } from "@/sites/quiz.taytrongbantay.com/components/link-button";
import { PageHeader } from "@/sites/quiz.taytrongbantay.com/components/page-header";
import { PageSkeleton } from "@/sites/quiz.taytrongbantay.com/components/page-skeleton";
import { Panel } from "@/sites/quiz.taytrongbantay.com/components/panel";

import { useAccountRules } from "../hooks/use-account-rules";
import {
    mapChangePasswordValidationErrors,
    mapProfileValidationErrors,
    toUpdateProfileRequest,
    type ChangePasswordFormValues,
    type UpdateProfileFormValues,
} from "../lib/profile";
import { useChangePasswordStore } from "../stores/change-password.store";
import { useProfileStore } from "../stores/profile.store";
import { AvatarSection } from "./avatar-section";
import { BirthDateInput } from "./birth-date-input";
import { ChurchPicker } from "./church-picker";

/**
 * Trang hồ sơ (#16): ảnh đại diện (#62, `AvatarSection`), xem / sửa thông tin cá nhân (trừ email, vai trò)
 * qua `GET/PUT /profile` và đổi mật khẩu qua `PUT /auth/change-password`.
 */
export function ProfilePanel() {
    const t = useTranslations("quiz.profile");
    const tAuth = useTranslations("quiz.auth");
    const tErrors = useTranslations("errors");
    const rules = useAccountRules();
    const notifier = useNotifier();
    // Bật / tắt chế độ sửa: state UI cục bộ.
    const [editing, setEditing] = useState(false);
    const [profileForm] = Form.useForm<UpdateProfileFormValues>();
    const [passwordForm] = Form.useForm<ChangePasswordFormValues>();
    const { account, church, error, saving, saveError, load, update, clearSaveError, reset } = useProfileStore();
    const { submitting: changingPassword, error: passwordError, submit: changePassword, reset: resetPassword } = useChangePasswordStore();

    useEffect(() => {
        void load();
        return () => {
            reset();
            resetPassword();
        };
    }, [load, reset, resetPassword]);

    const mappedProfileErrors = saveError?.code === ApiErrorCode.Validation ? mapProfileValidationErrors(saveError) : [];
    const mappedPasswordErrors = passwordError?.code === ApiErrorCode.Validation ? mapChangePasswordValidationErrors(passwordError) : [];

    useEffect(() => {
        if (saveError?.code !== ApiErrorCode.Validation) return;
        const fields = mapProfileValidationErrors(saveError);
        if (fields.length > 0) profileForm.setFields(fields);
    }, [saveError, profileForm]);

    useEffect(() => {
        if (passwordError?.code !== ApiErrorCode.Validation) return;
        const fields = mapChangePasswordValidationErrors(passwordError);
        if (fields.length > 0) passwordForm.setFields(fields);
    }, [passwordError, passwordForm]);

    if (error?.code === ApiErrorCode.Unauthorized) {
        return (
            <Panel className="p-6 sm:p-8">
                <Result
                    status="403"
                    title={t("unauthorizedTitle")}
                    subTitle={t("unauthorizedDescription")}
                    extra={<LinkButton href="/sign-in?next=/profile">{t("signIn")}</LinkButton>}
                />
            </Panel>
        );
    }

    if (error) return <ErrorState onRetry={() => void load()} />;
    if (!account) return <PageSkeleton />;

    const formValues: UpdateProfileFormValues = {
        email: account.email,
        fullName: account.fullName,
        church: { churchId: account.churchId, churchOther: account.churchOther },
        birthDate: account.birthDate ? String(dmyDate.toPlain(account.birthDate)) : "",
    };
    const churchName = church?.name ?? account.churchOther ?? "";

    const saveErrorMessage =
        !saveError || (saveError.code === ApiErrorCode.Validation && mappedProfileErrors.length > 0) ? null : tErrors(saveError.code);
    const passwordErrorMessage =
        !passwordError || (passwordError.code === ApiErrorCode.Validation && mappedPasswordErrors.length > 0)
            ? null
            : tErrors(passwordError.code);

    async function handleSaveProfile(values: UpdateProfileFormValues) {
        const updated = await update(toUpdateProfileRequest(values));
        if (!updated) return;
        notifier.success(t("info.saved"));
        setEditing(false);
    }

    async function handleChangePassword(values: ChangePasswordFormValues) {
        const ok = await changePassword({
            current_password: values.currentPassword,
            password: values.password,
            password_confirmation: values.passwordConfirmation,
        });
        if (!ok) return;
        passwordForm.resetFields();
        notifier.success(t("password.changed"));
    }

    function handleStartEdit() {
        clearSaveError();
        profileForm.setFieldsValue(formValues);
        setEditing(true);
    }

    function handleCancelEdit() {
        clearSaveError();
        setEditing(false);
    }

    return (
        <>
            <PageHeader title={t("title")} description={t("description")} />
            <div className="flex flex-col gap-6">
                <AvatarSection />

                <Panel as="section" className="p-6 sm:p-8">
                    <div className="mb-5 flex items-center justify-between gap-3">
                        <h2 className="font-display text-2xl font-extrabold">{t("info.title")}</h2>
                        {!editing && <Button onClick={handleStartEdit}>{t("info.edit")}</Button>}
                    </div>
                    {editing ? (
                        <Form<UpdateProfileFormValues>
                            form={profileForm}
                            layout="vertical"
                            requiredMark={false}
                            initialValues={formValues}
                            onFinish={handleSaveProfile}
                            disabled={saving}
                        >
                            {saveErrorMessage && <Alert type="error" showIcon title={saveErrorMessage} className="mb-5" role="alert" />}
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
                                <Button onClick={handleCancelEdit} disabled={saving}>
                                    {t("info.cancel")}
                                </Button>
                                <Button type="primary" htmlType="submit" loading={saving}>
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
                    <Form<ChangePasswordFormValues>
                        form={passwordForm}
                        layout="vertical"
                        requiredMark={false}
                        initialValues={{ currentPassword: "", password: "", passwordConfirmation: "" }}
                        onFinish={handleChangePassword}
                        disabled={changingPassword}
                        className="max-w-md"
                    >
                        {passwordErrorMessage && <Alert type="error" showIcon title={passwordErrorMessage} className="mb-5" role="alert" />}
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
                        <Button type="primary" htmlType="submit" loading={changingPassword}>
                            {t("password.submit")}
                        </Button>
                    </Form>
                </Panel>
            </div>
        </>
    );
}
