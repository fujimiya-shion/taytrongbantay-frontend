import type { ApiResult } from "@/lib/http/api-result";
import type { GameAssignment } from "@/sites/quiz.taytrongbantay.com/entities/game-assignment.entity";
import type { GameSubmissionResult } from "@/sites/quiz.taytrongbantay.com/entities/game-submission-result.entity";

export type GamePlayMode = "face" | "hand" | "fingerCount";

export interface IGamePlayRepository {
    getAssignment(mode?: GamePlayMode): ApiResult<GameAssignment>;
    submit(questionId: string, answerId: string): Promise<ApiResult<GameSubmissionResult>>;
}
