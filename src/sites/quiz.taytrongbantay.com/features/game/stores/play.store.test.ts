import { expect, it, vi } from "vitest";
import { createPlayStore, type PlayRepository } from "./play.store";

const assignment = {
    questions: [{ id: "q", prompt: "Question", answers: [{ id: "a", label: "A" }, { id: "b", label: "B" }] }],
    timeMs: 10000, lives: 2, shuffleQuestions: false, shuffleAnswers: false,
};

it("locks a question across pointer and gesture and ignores a stale result after reset", async () => {
    let finish!: (result: { correct: boolean; score: number }) => void;
    const submit = vi.fn<PlayRepository["submit"]>(() => new Promise((resolve) => { finish = resolve; }));
    const play = createPlayStore({ submit });
    play.getState().startSession(assignment, 1000);
    const first = play.getState().select({ answerId: "a", source: "pointer" }, 3000);
    await play.getState().select({ answerId: "b", source: "gesture" }, 3000);
    expect(submit).toHaveBeenCalledOnce();
    play.getState().reset();
    finish({ correct: true, score: 1 });
    await first;
    expect(play.getState().phase).toBe("idle");
    expect(play.getState().score).toBe(0);
});

it("uses the absolute start and deadline, including a late timer tick", async () => {
    const submit = vi.fn<PlayRepository["submit"]>();
    const play = createPlayStore({ submit });
    play.getState().startSession(assignment, 1000);
    await play.getState().select({ answerId: "a", source: "pointer" }, 2999);
    play.getState().tick(13000);
    expect(play.getState().phase).toBe("expired");
    await play.getState().select({ answerId: "a", source: "gesture" }, 13000);
    expect(submit).not.toHaveBeenCalled();
});

it("shuffles display positions without changing answer IDs, and applies lives and question time", async () => {
    const submit = vi.fn<PlayRepository["submit"]>().mockResolvedValue({ correct: false, score: 0 });
    const play = createPlayStore({ submit }, () => 0);
    play.getState().startSession({
        questions: [
            { id: "q1", prompt: "First", answers: [{ id: "a", label: "A" }, { id: "b", label: "B" }] },
            { id: "q2", prompt: "Second", answers: [{ id: "x", label: "X" }, { id: "y", label: "Y" }] },
            { id: "q3", prompt: "Third", answers: [{ id: "m", label: "M" }, { id: "n", label: "N" }] },
        ],
        timeMs: 3000,
        lives: 2,
        shuffleQuestions: true,
        shuffleAnswers: true,
    }, 1000);
    expect(play.getState().question?.id).toBe("q2");
    expect(play.getState().question?.answers[0].id).toBe("y");
    await play.getState().select({ answerId: "y", source: "gesture" }, 3000);
    expect(submit).toHaveBeenCalledWith("q2", { answerId: "y", source: "gesture" });
    expect(play.getState().lives).toBe(1);
    play.getState().next(4500);
    play.getState().tick(9500);
    play.getState().tick(9600);
    expect(play.getState()).toMatchObject({ phase: "expired", lives: 0, index: 1, total: 3 });
    play.getState().next(9700);
    expect(play.getState().index).toBe(1);
});

it("rejects non-binary questions and keeps accumulated score and lives on failure", async () => {
    const submit = vi.fn<PlayRepository["submit"]>()
        .mockResolvedValueOnce({ correct: true, score: 2 }).mockRejectedValueOnce(new Error());
    const play = createPlayStore({ submit });
    const question = { id: "one", prompt: "First", answers: [{ id: "a", label: "A" }, { id: "b", label: "B" }] };
    const config = { timeMs: 10000, lives: 2, shuffleQuestions: false, shuffleAnswers: false };
    expect(play.getState().startSession({ ...config, questions: [{ ...question, answers: question.answers.slice(0, 1) }] }, 1000)).toBe(false);
    expect(play.getState().phase).toBe("idle");
    expect(play.getState().startSession({ ...config, questions: [question, { ...question, id: "two" }] }, 1000)).toBe(true);
    await play.getState().select({ answerId: "a", source: "pointer" }, 3000);
    play.getState().next(4000);
    await play.getState().select({ answerId: "b", source: "pointer" }, 6000);
    expect(play.getState()).toMatchObject({ phase: "failed", lives: 2, score: 2 });
    play.getState().next(6100);
    expect(play.getState().index).toBe(1);
});

it("allows four distinct answer IDs only when the caller selects the four-choice rule", async () => {
    const submit = vi.fn<PlayRepository["submit"]>().mockResolvedValue({ correct: true, score: 1 });
    const play = createPlayStore({ submit }, () => 0);
    const answers = [{ id: "a", label: "A" }, { id: "b", label: "B" }, { id: "c", label: "C" }, { id: "d", label: "D" }];
    const config = { ...assignment, shuffleAnswers: true, questions: [{ id: "four", prompt: "Question", answers }] };
    expect(play.getState().startSession(config, 1000)).toBe(false);
    expect(play.getState().startSession({ ...config, questions: [{ ...config.questions[0], answers: [...answers.slice(0, 3), answers[0]] }] }, 1000, 4)).toBe(false);
    expect(play.getState().startSession(config, 1000, 4)).toBe(true);
    const displayed = play.getState().question!.answers;
    expect(displayed.map(({ id }) => id)).toEqual(["b", "c", "d", "a"]);
    await play.getState().select({ answerId: displayed[2].id, source: "gesture" }, 3000);
    expect(submit).toHaveBeenCalledWith("four", { answerId: "d", source: "gesture" });
});
