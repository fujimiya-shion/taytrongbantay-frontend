"use client";

import { Alert, Button, Popconfirm } from "antd";
import { useTranslations } from "next-intl";
import { useEffect, useRef, useState, type ChangeEvent } from "react";

import { ApiErrorCode } from "@/lib/http/api-exception";
import { useNotifier } from "@/shared/hooks/use-notifier";
import { AccountAvatar } from "@/sites/quiz.taytrongbantay.com/components/account-avatar";
import { Panel } from "@/sites/quiz.taytrongbantay.com/components/panel";
import { useAuthStore } from "@/sites/quiz.taytrongbantay.com/stores/auth.store";

import { AVATAR_ACCEPT } from "../lib/avatar";
import { useAvatarStore } from "../stores/avatar.store";

/**
 * Ảnh đại diện trên trang hồ sơ (#62, US-02.14): chọn ảnh → kiểm tra loại / dung lượng ngay ở trình duyệt → xem trước
 * (tròn, cắt vuông ở giữa giống ảnh backend lưu) → Lưu / Hủy; gỡ ảnh khi đang có.
 * Tài khoản đọc từ `useAuthStore` (trang hồ sơ đã tải qua đó) — tải lên xong thì header đổi ảnh cùng lúc.
 */
export function AvatarSection() {
    const t = useTranslations("quiz.profile.avatar");
    const tErrors = useTranslations("errors");
    const notifier = useNotifier();
    const fullName = useAuthStore((state) => state.account?.fullName ?? "");
    const avatarUrl = useAuthStore((state) => state.account?.avatarUrl ?? null);
    const { uploading, removing, fileProblem, error, check, upload, remove, clearError, reset } = useAvatarStore();
    const inputRef = useRef<HTMLInputElement>(null);
    // Ảnh đang xem trước (chưa lưu): file + object URL của tab — state UI cục bộ, thu hồi URL khi đổi / rời trang.
    const [preview, setPreview] = useState<{ file: File; url: string } | null>(null);

    useEffect(() => reset, [reset]);
    useEffect(() => {
        if (!preview) return;
        return () => URL.revokeObjectURL(preview.url);
    }, [preview]);

    const errorMessage = fileProblem
        ? t(`errors.${fileProblem}`)
        : error
            ? error.code === ApiErrorCode.Validation
                ? t("errors.invalid")
                : tErrors(error.code)
            : null;

    function handlePick() {
        clearError();
        inputRef.current?.click();
    }

    function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
        const file = event.target.files?.[0];
        // Cho phép chọn lại đúng file đó lần sau.
        event.target.value = "";
        if (!file) return;
        if (!check(file)) {
            setPreview(null);
            return;
        }
        setPreview({ file, url: URL.createObjectURL(file) });
    }

    async function handleSave() {
        if (!preview) return;
        const updated = await upload(preview.file);
        // Lỗi → bỏ ảnh xem trước, hiện lại ảnh cũ kèm thông báo lỗi.
        setPreview(null);
        if (updated) notifier.success(t("uploaded"));
    }

    function handleCancel() {
        clearError();
        setPreview(null);
    }

    async function handleRemove() {
        const updated = await remove();
        if (updated) notifier.success(t("removed"));
    }

    return (
        <Panel as="section" className="p-6 sm:p-8">
            <h2 className="mb-5 font-display text-2xl font-extrabold">{t("title")}</h2>
            <div className="flex flex-col items-center gap-5 sm:flex-row sm:items-center">
                <AccountAvatar
                    name={fullName}
                    url={preview?.url ?? avatarUrl}
                    size="lg"
                    alt={preview ? t("previewAlt") : t("alt", { name: fullName })}
                />
                <div className="flex w-full flex-col gap-3">
                    <p className="text-sm text-muted">{preview ? t("previewHint") : t("hint")}</p>
                    {errorMessage && <Alert type="error" showIcon title={errorMessage} role="alert" />}
                    <div className="flex flex-wrap gap-2">
                        {preview ? (
                            <>
                                <Button type="primary" loading={uploading} onClick={handleSave}>
                                    {t("save")}
                                </Button>
                                <Button onClick={handleCancel} disabled={uploading}>
                                    {t("cancel")}
                                </Button>
                            </>
                        ) : (
                            <>
                                <Button type="primary" onClick={handlePick} disabled={removing}>
                                    {avatarUrl ? t("change") : t("choose")}
                                </Button>
                                {avatarUrl && (
                                    <Popconfirm
                                        title={t("removeConfirm")}
                                        description={t("removeConfirmDescription")}
                                        okText={t("remove")}
                                        cancelText={t("cancel")}
                                        okButtonProps={{ danger: true }}
                                        onConfirm={handleRemove}
                                    >
                                        <Button danger loading={removing}>
                                            {t("remove")}
                                        </Button>
                                    </Popconfirm>
                                )}
                            </>
                        )}
                    </div>
                </div>
            </div>
            <input
                ref={inputRef}
                type="file"
                accept={AVATAR_ACCEPT}
                aria-label={t("fileInput")}
                className="hidden"
                tabIndex={-1}
                onChange={handleFileChange}
            />
        </Panel>
    );
}
