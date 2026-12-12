"use client";

import { Radio, Segmented } from "antd";
import { useTranslations } from "next-intl";

import { ACCOUNT_TYPES, type AccountType } from "@/sites/quiz.taytrongbantay.com/entities/account.entity";

interface Props {
    value?: AccountType;
    onChange?: (value: AccountType) => void;
    /** `cards`: hai ô lớn có mô tả (đăng ký); `segmented`: thanh chọn gọn (đăng nhập, quên mật khẩu). */
    variant?: "cards" | "segmented";
    id?: string;
}

/**
 * Chọn loại tài khoản (Thiếu niên / ACHD). Hai loại nằm ở hai bảng riêng ở backend (DEC-14) nên đăng nhập và
 * quên mật khẩu cũng cần biết loại tài khoản. Dùng làm control của `Form.Item`.
 */
export function AccountTypeField({ value, onChange, variant = "cards", id }: Props) {
    const t = useTranslations("quiz.auth.accountType");

    if (variant === "segmented") {
        return (
            <Segmented<AccountType>
                id={id}
                block
                value={value}
                onChange={onChange}
                options={ACCOUNT_TYPES.map((type) => ({ value: type, label: t(type) }))}
            />
        );
    }

    return (
        <Radio.Group id={id} value={value} onChange={(event) => onChange?.(event.target.value)} className="grid w-full gap-3 sm:grid-cols-2">
            {ACCOUNT_TYPES.map((type) => (
                <Radio
                    key={type}
                    value={type}
                    className={`m-0! flex! items-start! gap-1 rounded-card border-2 border-ink p-4 transition [&_.ant-radio]:mt-1 [&_.ant-radio]:self-start ${value === type ? "bg-accent-soft shadow-hard-sm" : "bg-surface"}`}
                >
                    <span className="flex flex-col gap-0.5">
                        <span className="font-display text-lg leading-tight font-extrabold text-ink">{t(type)}</span>
                        <span className="text-sm text-muted">{t(`${type}Hint`)}</span>
                    </span>
                </Radio>
            ))}
        </Radio.Group>
    );
}
