import { create, type StateCreator } from "zustand";

import { MAX_SAMPLE_GAP_MS } from "../lib/detection-loop";
import { HOLD_MS, type AnswerId, type AnswerSelection } from "../lib/game-play";
import { createHoldToSelect } from "../lib/hold-to-select";

interface AnswerSelectionState {
    progress: number;
    selection: AnswerSelection<AnswerId> | null;
}

interface AnswerSelectionStore extends AnswerSelectionState {
    trackCandidate(candidate: AnswerId | null, timestampMs: number): void;
    selectAnswer(answer: AnswerSelection<AnswerId>): void;
    resetGesture(): void;
    reset(): void;
}

const initialState: AnswerSelectionState = { progress: 0, selection: null };

export const answerSelectionStoreCreator: StateCreator<AnswerSelectionStore> = (set, get) => {
    const hold = createHoldToSelect<AnswerId>({ holdMs: HOLD_MS, maxGapMs: MAX_SAMPLE_GAP_MS });
    let seenNeutral = false;

    function clearHold() {
        hold.reset();
        seenNeutral = false;
    }

    return {
        ...initialState,
        trackCandidate(candidate, timestampMs) {
            const { selection, progress } = get();
            if (selection) return;
            if (candidate === null) seenNeutral = true;
            if (!seenNeutral) return;

            const state = hold.update(candidate, timestampMs);
            const nextProgress = Math.floor(state.progress * 20) * 5;
            if (state.selectedId !== null) {
                set({ progress: nextProgress, selection: { source: "gesture", answerId: state.selectedId } });
            } else if (progress !== nextProgress) {
                set({ progress: nextProgress });
            }
        },
        selectAnswer(answer) {
            if (!get().selection) set({ selection: answer });
        },
        resetGesture() {
            clearHold();
            if (get().progress !== 0) set({ progress: 0 });
        },
        reset() {
            clearHold();
            set(initialState);
        },
    };
};

export const useAnswerSelectionStore = create<AnswerSelectionStore>()(answerSelectionStoreCreator);
