import type { JsonValue } from "@/lib/serialization/serializable";

/** Chuyển đổi hai chiều cho một field: dữ liệu thô ⇄ giá trị trong entity. */
export interface FieldTransformer<TValue = unknown> {
    toEntity(raw: unknown): TValue;
    toPlain(value: TValue): JsonValue;
}

const pad = (n: number) => String(n).padStart(2, "0");

/** Ngày dạng `d/m/Y` (format backend dùng cho `birth_date`) ⇄ `Date` (giờ địa phương, 00:00). */
export const dmyDate: FieldTransformer<Date | null> = {
    toEntity(raw) {
        if (raw instanceof Date) return raw;
        if (typeof raw !== "string") return null;
        const match = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(raw.trim());
        if (!match) return null;
        const [, d, m, y] = match.map(Number);
        const date = new Date(y, m - 1, d);
        return date.getFullYear() === y && date.getMonth() === m - 1 && date.getDate() === d ? date : null;
    },
    toPlain(value) {
        if (!value) return null;
        return `${pad(value.getDate())}/${pad(value.getMonth() + 1)}/${value.getFullYear()}`;
    },
};
