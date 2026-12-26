import { BaseEntity } from "@/lib/mapping/base.entity";
import { Field } from "@/lib/mapping/field.decorator";

export class GameAnswer extends BaseEntity {
    @Field("id", { type: String })
    id!: string;

    @Field("label", { type: String })
    label!: string;
}
