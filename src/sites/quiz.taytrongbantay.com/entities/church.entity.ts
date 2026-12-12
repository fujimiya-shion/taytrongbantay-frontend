import { BaseEntity } from "@/lib/mapping/base.entity";
import { Field } from "@/lib/mapping/field.decorator";

/** Cấp Hội thánh theo danh bạ HTTLVN (BRD §3). */
export const ChurchLevel = {
    ChiHoi: "chi_hoi",
    HoiNhanh: "hoi_nhanh",
    DiemNhom: "diem_nhom",
} as const;

export type ChurchLevel = (typeof ChurchLevel)[keyof typeof ChurchLevel];

/**
 * Hội thánh (module Catalog). Field theo mô hình dữ liệu BRD §6 (`churches`) — backend chưa có Resource (#114):
 * khi có, đối chiếu lại key ở đây trước.
 */
export class Church extends BaseEntity {
    @Field("id", { type: Number })
    id!: number;

    @Field("name", { type: String })
    name!: string;

    @Field("level", { type: String })
    level!: ChurchLevel;

    @Field("parent_id", { type: Number })
    parentId!: number | null;

    @Field("province", { type: String })
    province!: string;

    @Field("ward", { type: String })
    ward!: string | null;
}
