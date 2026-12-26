import { BaseEntity } from "@/lib/mapping/base.entity";
import { Field, Nested } from "@/lib/mapping/field.decorator";

import { GameQuestion } from "./game-question.entity";

export class GameAssignment extends BaseEntity {
    @Field("time_ms", { type: Number })
    timeMs!: number;

    @Field("lives", { type: Number })
    lives!: number;

    @Field("shuffle_questions", { type: Boolean })
    shuffleQuestions!: boolean;

    @Field("shuffle_answers", { type: Boolean })
    shuffleAnswers!: boolean;

    @Nested(() => GameQuestion, "questions", { array: true })
    questions!: readonly GameQuestion[];
}
