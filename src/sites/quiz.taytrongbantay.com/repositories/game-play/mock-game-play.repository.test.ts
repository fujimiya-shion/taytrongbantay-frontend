import { expect, it, vi } from "vitest";

import { EntityMapper } from "@/lib/mapping/entity.mapper";

import { MockGamePlayRepository } from "./mock-game-play.repository";

it.each([
    ["face", "arithmetic", 2],
    ["hand", "arithmetic", 2],
    ["fingerCount", "finger-add", 4],
] as const)("maps the %s assignment and its nested questions and answers", (mode, firstQuestionId, answerCount) => {
    const repository = new MockGamePlayRepository();
    const result = repository.getAssignment(mode);
    expect(result.ok).toBe(true);
    if (!result.ok) throw result.error;

    const { questions, ...settings } = result.data;
    expect(settings).toEqual({ timeMs: 15000, lives: 2, shuffleQuestions: true, shuffleAnswers: true });
    expect(questions).toHaveLength(3);
    expect(questions[0].id).toBe(firstQuestionId);
    expect(questions.every(({ answers }) => answers.length === answerCount)).toBe(true);
    expect(EntityMapper.toPlain(result.data)).toEqual({
        time_ms: 15000,
        lives: 2,
        shuffle_questions: true,
        shuffle_answers: true,
        questions: questions.map(({ id, prompt, answers }) => ({ id, prompt, answers: answers.map(({ id, label }) => ({ id, label })) })),
    });

    const next = repository.getAssignment(mode);
    if (!next.ok) throw next.error;
    expect(next.data.questions[0].answers[0]).not.toBe(questions[0].answers[0]);
});

it("scores only known preview questions", async () => {
    const repository = new MockGamePlayRepository();
    const correct = await repository.submit("arithmetic", "a");
    if (!correct.ok) throw correct.error;
    expect(EntityMapper.toPlain(correct.data)).toEqual({ correct: true, score: 1 });
    expect(await repository.submit("arithmetic", "b")).toMatchObject({ ok: true, data: { correct: false, score: 0 } });
    expect(await repository.submit("finger-add", "seven")).toMatchObject({ ok: true, data: { correct: true, score: 1 } });
    expect(await repository.submit("finger-add", "a")).toMatchObject({ ok: false });
    expect(await repository.submit("toString", "a")).toMatchObject({ ok: false });
});

it("serves mock data independently of the runtime environment", async () => {
    vi.stubEnv("NODE_ENV", "production");
    try {
        const repository = new MockGamePlayRepository();
        expect(repository.getAssignment()).toMatchObject({ ok: true });
        expect(await repository.submit("arithmetic", "a")).toMatchObject({ ok: true, data: { correct: true, score: 1 } });
    } finally {
        vi.unstubAllEnvs();
    }
});
