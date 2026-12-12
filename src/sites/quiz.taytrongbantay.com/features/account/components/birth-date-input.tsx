"use client";

import { Input } from "antd";
import { useTranslations } from "next-intl";

import { formatDmyInput } from "../lib/validation";

/**
 * Ô nhập ngày sinh dạng dd/mm/yyyy (định dạng backend `d/m/Y`). Dùng ô gõ số thay cho lịch: trên điện thoại gõ
 * 8 chữ số nhanh hơn cuộn lịch về chục năm trước; dấu `/` tự chèn.
 */
export function BirthDateInput({ id, value, onChange }: { id?: string; value?: string; onChange?: (value: string) => void }) {
    const t = useTranslations("quiz.auth.fields");

    return (
        <Input
            id={id}
            inputMode="numeric"
            autoComplete="bday"
            placeholder={t("birthDatePlaceholder")}
            maxLength={10}
            value={value}
            onChange={(event) => onChange?.(formatDmyInput(event.target.value))}
        />
    );
}
