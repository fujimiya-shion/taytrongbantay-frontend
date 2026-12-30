import { expect, it } from "vitest";
import { createStore } from "zustand/vanilla";

import { answerSelectionStoreCreator } from "./answer-selection.store";

it("waits for neutral and a full hold, then confirms only once", () => {
    const store = createStore(answerSelectionStoreCreator);
    const { trackCandidate, selectAnswer } = store.getState();

    for (const at of [0, 200, 400, 600, 800, 1000]) trackCandidate("left", at);
    expect(store.getState()).toMatchObject({ progress: 0, selection: null });

    trackCandidate(null, 1100);
    for (const at of [1200, 1400, 1600, 1800, 2000, 2199]) trackCandidate("left", at);
    expect(store.getState()).toMatchObject({ progress: 95, selection: null });
    trackCandidate("left", 2200);
    selectAnswer({ source: "pointer", answerId: "right" });

    expect(store.getState()).toMatchObject({
        progress: 100,
        selection: { source: "gesture", answerId: "left" },
    });
});

it("clears partial progress on tracking loss and requires neutral again", () => {
    const store = createStore(answerSelectionStoreCreator);
    const { trackCandidate, resetGesture } = store.getState();

    trackCandidate(null, 0);
    trackCandidate("right", 100);
    trackCandidate("right", 300);
    expect(store.getState().progress).toBe(20);

    resetGesture();
    for (const at of [400, 600, 800, 1000, 1200, 1400]) trackCandidate("right", at);
    expect(store.getState()).toMatchObject({ progress: 0, selection: null });
});

it("preserves the first direct selection when tracking resets and clears it on round reset", () => {
    const store = createStore(answerSelectionStoreCreator);
    const { selectAnswer, resetGesture, reset } = store.getState();

    selectAnswer({ source: "pointer", answerId: "left" });
    selectAnswer({ source: "pointer", answerId: "right" });
    resetGesture();
    expect(store.getState().selection).toEqual({ source: "pointer", answerId: "left" });

    reset();
    expect(store.getState()).toMatchObject({ progress: 0, selection: null });
    selectAnswer({ source: "pointer", answerId: "right" });
    expect(store.getState().selection).toEqual({ source: "pointer", answerId: "right" });
});
