import { BaseEntity } from "@/lib/mapping/base.entity";
import { Field } from "@/lib/mapping/field.decorator";

export class GameSubmissionResult extends BaseEntity {
    @Field("correct", { type: Boolean })
    correct!: boolean;

    @Field("score", { type: Number })
    score!: number;
}
