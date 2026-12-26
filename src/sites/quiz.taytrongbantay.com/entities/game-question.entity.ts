import { BaseEntity } from "@/lib/mapping/base.entity";
import { Field, Nested } from "@/lib/mapping/field.decorator";

import { GameAnswer } from "./game-answer.entity";

export class GameQuestion extends BaseEntity {
    @Field("id", { type: String })
    id!: string;

    @Field("prompt", { type: String })
    prompt!: string;

    @Nested(() => GameAnswer, "answers", { array: true })
    answers!: readonly GameAnswer[];
}
