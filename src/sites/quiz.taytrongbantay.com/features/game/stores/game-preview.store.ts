import { resolveQuizClient } from "../../../ioc/client";
import { QUIZ_TOKENS } from "../../../ioc/tokens";
import type { GamePreviewMode } from "../../../repositories/game-preview/game-preview.repository.interface";
import { createPlayStore } from "./play.store";

export const gamePreviewStore = createPlayStore({
    async submit(questionId, selection) {
        const result = await resolveQuizClient(QUIZ_TOKENS.GamePreviewRepository).submit(questionId, selection.answerId);
        if (!result.ok) throw result.error;
        return result.data;
    },
}, () => Math.random());

export function startGamePreview(mode: GamePreviewMode, at: number) {
    const result = resolveQuizClient(QUIZ_TOKENS.GamePreviewRepository).getAssignment(mode);
    if (!result.ok) return false;
    return gamePreviewStore.getState().startSession(result.data, at, mode === "fingerCount" ? 4 : 2);
}
