"use client";

import { Button, Input, Select } from "antd";
import { useTranslations } from "next-intl";
import { useEffect } from "react";

import { useChurchPickerStore } from "../stores/church-picker.store";
import { CHURCH_OTHER_MAX } from "../lib/validation";
import { EMPTY_CHURCH_SELECTION, type ChurchSelection } from "../lib/church-selection";

const OTHER = "other";

interface Props {
    id?: string;
    value?: ChurchSelection;
    onChange?: (value: ChurchSelection) => void;
}

/**
 * Ô chọn Hội thánh (#17): lọc theo Tỉnh/Thành, tìm theo tên (repository tìm, không dấu vẫn khớp), hoặc chọn "Khác".
 * Dữ liệu qua `useChurchPickerStore` → `IChurchRepository` (mock hoặc API theo `ioc/data-sources.ts`).
 * Là control của `Form.Item` (nhận `value` / `onChange`).
 */
export function ChurchPicker({ id, value = EMPTY_CHURCH_SELECTION, onChange }: Props) {
    const t = useTranslations("quiz.church");
    const tErrors = useTranslations("errors");
    const { provinces, province, query, results, selected, loading, error, init, setProvince, search, select, reset } = useChurchPickerStore();
    const isOther = value.churchOther !== null;

    // Nạp một lần khi mở ô chọn; Hội thánh có sẵn trong form (trang hồ sơ) được tải để hiện tên.
    const initialChurchId = value.churchId;
    useEffect(() => {
        void init(initialChurchId);
        return reset;
        // eslint-disable-next-line react-hooks/exhaustive-deps -- chỉ nạp lúc mount
    }, []);

    const noMatch = !loading && !error && query.trim() !== "" && results.length === 0;
    const options = [
        ...results.map((church) => ({
            value: church.id,
            label: church.name,
            description: `${t(`level.${church.level}`)} · ${church.province}`,
        })),
        { value: OTHER, label: t("church.other"), description: noMatch ? t("church.notFound") : "" },
    ];
    // Hội thánh đang chọn có thể không nằm trong kết quả tìm: tên lấy từ `selected`, không chèn vào danh sách gợi ý.
    const current = [selected, ...results].find((church) => church?.id === value.churchId);

    const handleChange = (next: number | string) => {
        if (next === OTHER) {
            void select(null);
            onChange?.({ churchId: null, churchOther: "" });
            return;
        }
        void select(Number(next));
        onChange?.({ churchId: Number(next), churchOther: null });
    };

    return (
        <div className="flex flex-col gap-3">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <Select<string>
                    allowClear
                    aria-label={t("province.label")}
                    placeholder={t("province.placeholder")}
                    value={province ?? undefined}
                    onChange={(next) => void setProvince(next ?? null)}
                    options={provinces.map((name) => ({ value: name, label: name }))}
                />
                <Select<number | string>
                    id={id}
                    showSearch={{ filterOption: false, onSearch: (query) => void search(query) }}
                    // Đóng danh sách thì antd xoá chữ trong ô tìm: xoá luôn từ khoá để lần mở sau không bị lọc ngầm.
                    onOpenChange={(open) => {
                        if (!open && query) void search("");
                    }}
                    loading={loading}
                    aria-label={t("church.label")}
                    placeholder={t("church.placeholder")}
                    // Chưa có tên thì để trống, tránh hiện số id.
                    value={isOther ? OTHER : current?.id}
                    labelRender={({ label }) => label ?? current?.name}
                    onChange={handleChange}
                    options={options}
                    optionRender={(option) => (
                        <span className="flex flex-col py-0.5 whitespace-normal">
                            <span>{option.data.label}</span>
                            {option.data.description && <span className="text-xs text-muted">{option.data.description}</span>}
                        </span>
                    )}
                />
            </div>
            {error && (
                <div role="alert" className="flex flex-wrap items-center justify-between gap-2 text-sm">
                    <span>{tErrors(error.code)}</span>
                    <Button onClick={() => void init(value.churchId)}>{t("retry")}</Button>
                </div>
            )}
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
