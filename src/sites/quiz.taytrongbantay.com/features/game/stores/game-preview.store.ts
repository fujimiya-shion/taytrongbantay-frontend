import { resolveQuizClient } from "../../../ioc/client";
import { QUIZ_TOKENS } from "../../../ioc/tokens";
import type { GamePlayMode } from "../../../repositories/game-play/game-play.repository.interface";
import { createPlayStore } from "./play.store";

export const gamePreviewStore = createPlayStore({
    async submit(questionId, selection) {
        const result = await resolveQuizClient(QUIZ_TOKENS.GamePlayRepository).submit(questionId, selection.answerId);
        if (!result.ok) throw result.error;
        return result.data;
    },
}, () => Math.random());

export function startGamePreview(mode: GamePlayMode, at: number) {
    const result = resolveQuizClient(QUIZ_TOKENS.GamePlayRepository).getAssignment(mode);
    if (!result.ok) return false;
    return gamePreviewStore.getState().startSession(result.data, at, mode === "fingerCount" ? 4 : 2);
}
