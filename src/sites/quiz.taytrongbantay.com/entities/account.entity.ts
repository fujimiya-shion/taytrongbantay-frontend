import { BaseEntity } from "@/lib/mapping/base.entity";
import { Field } from "@/lib/mapping/field.decorator";
import { dmyDate } from "@/lib/mapping/transformers";

/** Loại tài khoản — khớp enum backend `AccountType` (Identity): `youth` = Thiếu niên, `mentor` = ACHD. */
export const AccountType = {
    Youth: "youth",
    Mentor: "mentor",
} as const;

export type AccountType = (typeof AccountType)[keyof typeof AccountType];

export const ACCOUNT_TYPES: readonly AccountType[] = [AccountType.Youth, AccountType.Mentor];

/** Trạng thái tài khoản — khớp enum backend `AccountStatus`. */
export const AccountStatus = {
    Pending: "pending",
    Active: "active",
    Rejected: "rejected",
    Locked: "locked",
} as const;

export type AccountStatus = (typeof AccountStatus)[keyof typeof AccountStatus];

/** Tài khoản đang đăng nhập — khớp `UserResource` / `MentorResource` của backend (Identity). */
export class Account extends BaseEntity {
    @Field("id", { type: Number })
    id!: number;

    @Field("full_name", { type: String })
    fullName!: string;

    @Field("email", { type: String })
    email!: string;

    @Field("account_type", { type: String })
    accountType!: AccountType;

    @Field("church_id", { type: Number })
    churchId!: number | null;

    /** Tên Hội thánh tự nhập khi chọn "Khác" (không có trong danh bạ). */
    @Field("church_other", { type: String })
    churchOther!: string | null;

    @Field("birth_date", { transformer: dmyDate })
    birthDate!: Date | null;

    @Field("status", { type: String })
    status!: AccountStatus;

    /** URL công khai của ảnh đại diện (đã cắt vuông 256×256); `null` → hiện chữ cái đầu của tên (`AccountAvatar`). */
    @Field("avatar_url", { type: String })
    avatarUrl!: string | null;
}
