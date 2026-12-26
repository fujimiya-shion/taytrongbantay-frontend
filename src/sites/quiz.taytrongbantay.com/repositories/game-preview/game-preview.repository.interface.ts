import type { ApiResult } from "@/lib/http/api-result";

export interface PlayQuestion {
    id: string;
    prompt: string;
    answers: readonly { id: string; label: string }[];
}

export interface PlayAssignment {
    questions: readonly PlayQuestion[];
    timeMs: number;
    lives: number;
    shuffleQuestions: boolean;
    shuffleAnswers: boolean;
}

export type GamePreviewMode = "face" | "hand" | "fingerCount";

export interface IGamePreviewRepository {
    getAssignment(mode?: GamePreviewMode): ApiResult<PlayAssignment>;
    submit(questionId: string, answerId: string): Promise<ApiResult<{ correct: boolean; score: number }>>;
}
