"use client";

import { Input, Select } from "antd";
import { useTranslations } from "next-intl";
import { useMemo, useState } from "react";

import { CHURCH_OTHER_MAX } from "../lib/validation";
import { EMPTY_CHURCH_SELECTION, type ChurchSelection } from "../lib/church-selection";
import { MOCK_CHURCHES, MOCK_PROVINCES } from "../lib/mock-churches";

const OTHER = "other";

/** Bỏ dấu tiếng Việt để tìm "an phu" vẫn ra "An Phú". */
const fold = (text: string) =>
    text
        .normalize("NFD")
        .replace(/\p{M}/gu, "")
        .replace(/đ/g, "d")
        .replace(/Đ/g, "D")
        .toLowerCase();

interface Props {
    id?: string;
    value?: ChurchSelection;
    onChange?: (value: ChurchSelection) => void;
}

/**
 * Ô chọn Hội thánh (#17): lọc theo Tỉnh/Thành, tìm theo tên (không dấu cũng được), hoặc chọn "Khác" và nhập tên.
 * Hiện dùng DỮ LIỆU GIẢ (`lib/mock-churches.ts`); #17 thay bằng API tìm kiếm có phân trang.
 * Là control của `Form.Item` (nhận `value` / `onChange`).
 */
export function ChurchPicker({ id, value = EMPTY_CHURCH_SELECTION, onChange }: Props) {
    const t = useTranslations("quiz.church");
    // Bộ lọc tỉnh chỉ là state UI của ô chọn (không phải dữ liệu form) → useState.
    const [province, setProvince] = useState<string | null>(null);
    const isOther = value.churchOther !== null;

    const options = useMemo(
        () => [
            ...MOCK_CHURCHES.filter((church) => !province || church.province === province).map((church) => ({
                value: church.id,
                label: church.name,
                searchText: fold(`${church.name} ${church.province}`),
                description: `${t(`level.${church.level}`)} · ${church.province}`,
            })),
            { value: OTHER, label: t("church.other"), searchText: fold(t("church.other")), description: "" },
        ],
        [province, t],
    );

    return (
        <div className="flex flex-col gap-3">
            <div className="grid gap-3 sm:grid-cols-2">
                <Select<string>
                    allowClear
                    aria-label={t("province.label")}
                    placeholder={t("province.placeholder")}
                    value={province ?? undefined}
                    onChange={(next) => setProvince(next ?? null)}
                    options={MOCK_PROVINCES.map((name) => ({ value: name, label: name }))}
                />
                <Select<number | string>
                    id={id}
                    showSearch={{ filterOption: (input, option) => (option?.searchText ?? "").includes(fold(input)) }}
                    aria-label={t("church.label")}
                    placeholder={t("church.placeholder")}
                    notFoundContent={t("church.notFound")}
                    value={isOther ? OTHER : (value.churchId ?? undefined)}
                    onChange={(next) =>
                        onChange?.(next === OTHER ? { churchId: null, churchOther: "" } : { churchId: Number(next), churchOther: null })
                    }
                    options={options}
                    optionRender={(option) => (
                        <span className="flex flex-col py-0.5">
                            <span>{option.data.label}</span>
                            {option.data.description && <span className="text-xs text-muted">{option.data.description}</span>}
                        </span>
                    )}
                />
            </div>
            {isOther && (
                <Input
                    aria-label={t("other.label")}
                    placeholder={t("other.placeholder")}
                    maxLength={CHURCH_OTHER_MAX}
                    value={value.churchOther ?? ""}
                    onChange={(event) => onChange?.({ churchId: null, churchOther: event.target.value })}
                />
            )}
        </div>
    );
}
