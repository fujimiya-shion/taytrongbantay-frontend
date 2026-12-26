import { ApiException } from "@/lib/http/api-exception";
import { ApiResult } from "@/lib/http/api-result";
import { EntityMapper } from "@/lib/mapping/entity.mapper";
import { GameAssignment } from "@/sites/quiz.taytrongbantay.com/entities/game-assignment.entity";
import { GameSubmissionResult } from "@/sites/quiz.taytrongbantay.com/entities/game-submission-result.entity";

import { fingerCountAssignment, previewAssignment } from "./game-play-questions.mock";
import type { GamePlayMode, IGamePlayRepository } from "./game-play.repository.interface";

export class MockGamePlayRepository implements IGamePlayRepository {
    getAssignment(mode: GamePlayMode = "face") {
        const assignment = mode === "fingerCount" ? fingerCountAssignment : previewAssignment;
        return ApiResult.success(EntityMapper.toEntity(GameAssignment, assignment));
    }

    async submit(questionId: string, answerId: string) {
        const { previewAnswers } = await import("./game-play.mock");
        if (!Object.hasOwn(previewAnswers, questionId)) return unavailable();
        const question = [...previewAssignment.questions, ...fingerCountAssignment.questions].find(({ id }) => id === questionId);
        if (!question?.answers.some(({ id }) => id === answerId)) return unavailable();
        const correct = previewAnswers[questionId] === answerId;
        return ApiResult.success(EntityMapper.toEntity(GameSubmissionResult, { correct, score: Number(correct) }));
    }
}

function unavailable() {
    return ApiResult.failure(ApiException.fromUnknown(new Error("Preview question unavailable")));
}
