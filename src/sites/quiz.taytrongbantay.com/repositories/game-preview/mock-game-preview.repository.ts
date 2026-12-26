import { ApiException } from "@/lib/http/api-exception";
import { ApiResult } from "@/lib/http/api-result";

import { fingerCountAssignment, previewAssignment } from "./game-preview-questions.mock";
import type { GamePreviewMode, IGamePreviewRepository } from "./game-preview.repository.interface";

export class MockGamePreviewRepository implements IGamePreviewRepository {
    getAssignment(mode: GamePreviewMode = "face") {
        if (process.env.NODE_ENV === "production") return unavailable();
        return ApiResult.success(mode === "fingerCount" ? fingerCountAssignment : previewAssignment);
    }

    async submit(questionId: string, answerId: string) {
        if (process.env.NODE_ENV === "production") return unavailable();
        const { previewAnswers } = await import("./game-preview.mock");
        if (!Object.hasOwn(previewAnswers, questionId)) return unavailable();
        const question = [...previewAssignment.questions, ...fingerCountAssignment.questions].find(({ id }) => id === questionId);
        if (!question?.answers.some(({ id }) => id === answerId)) return unavailable();
        const correct = previewAnswers[questionId] === answerId;
        return ApiResult.success({ correct, score: Number(correct) });
    }
}

function unavailable() {
    return ApiResult.failure(ApiException.fromUnknown(new Error("Preview question unavailable")));
}
