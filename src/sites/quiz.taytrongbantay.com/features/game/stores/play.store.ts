import { createStore } from "zustand/vanilla";

interface PlayQuestion {
    id: string;
    prompt: string;
    answers: readonly { id: string; label: string }[];
}

interface PlayAssignment {
    questions: readonly PlayQuestion[];
    timeMs: number;
    lives: number;
    shuffleQuestions: boolean;
    shuffleAnswers: boolean;
}

export interface AnswerSelection {
    answerId: string;
    source: "gesture" | "pointer";
}
export interface PlayRepository {
    submit(questionId: string, selection: AnswerSelection): Promise<{ correct: boolean; score: number }>;
}
type Phase = "idle" | "countdown" | "answering" | "submitting" | "feedback" | "expired" | "failed";
interface PlayState {
    phase: Phase;
    question: PlayQuestion | null;
    index: number;
    total: number;
    lives: number;
    score: number;
    correct: boolean | null;
    selectedAnswerId: string | null;
    seconds: number;
}
interface PlayStore extends PlayState {
    startSession(assignment: PlayAssignment, at: number, expectedChoices?: 2 | 4): boolean;
    next(at: number): void;
    tick(at: number): void;
    select(selection: AnswerSelection, at: number): Promise<void>;
    reset(): void;
}

const COUNTDOWN_MS = 2000;
const initial: PlayState = { phase: "idle", question: null, index: 0, total: 0, lives: 0, score: 0, correct: null, selectedAnswerId: null, seconds: 0 };

export function canAdvance({ phase, index, total, lives }: PlayState): boolean {
    return (phase === "feedback" || phase === "expired") && lives > 0 && index + 1 < total;
}

function prepareOrder<T>(items: readonly T[], shuffle: boolean, random: () => number): T[] {
    const result = [...items];
    if (!shuffle) return result;
    for (let index = result.length - 1; index > 0; index--) {
        const other = Math.floor(random() * (index + 1));
        [result[index], result[other]] = [result[other], result[index]];
    }
    return result;
}

export function createPlayStore(repository: PlayRepository, random = Math.random) {
    return createStore<PlayStore>()((set, get) => {
        let questions: PlayQuestion[] = [];
        let timeMs = 0;
        let opensAt = 0;
        let closesAt = 0;
        let revision = 0;

        function openQuestion(index: number, at: number) {
            revision++;
            opensAt = at + COUNTDOWN_MS;
            closesAt = opensAt + timeMs;
            set({ index, question: questions[index], phase: "countdown", correct: null, selectedAnswerId: null, seconds: COUNTDOWN_MS / 1000 });
        }

        return {
            ...initial,
            startSession(assignment, at, expectedChoices = 2) {
                const { timeMs: duration, lives, shuffleQuestions, shuffleAnswers } = assignment;
                if (!Number.isFinite(duration) || duration <= 0 || !Number.isInteger(lives) || lives <= 0
                    || assignment.questions.length === 0
                    || assignment.questions.some(({ answers }) => answers.length !== expectedChoices
                        || new Set(answers.map(({ id }) => id)).size !== expectedChoices)) return false;
                questions = prepareOrder(assignment.questions, shuffleQuestions, random).map((question) => ({
                    ...question,
                    answers: prepareOrder(question.answers, shuffleAnswers, random),
                }));
                timeMs = duration;
                set({ ...initial, lives, total: questions.length });
                openQuestion(0, at);
                return true;
            },
            next(at) {
                const state = get();
                if (canAdvance(state)) openQuestion(state.index + 1, at);
            },
            tick(at) {
                const { phase, seconds, lives } = get();
                if (phase !== "countdown" && phase !== "answering") return;
                if (at >= closesAt) {
                    set({ phase: "expired", seconds: 0, lives: Math.max(0, lives - 1) });
                    return;
                }
                const next = at >= opensAt ? "answering" : "countdown";
                const left = Math.ceil(((next === "countdown" ? opensAt : closesAt) - at) / 1000);
                if (next !== phase || left !== seconds) set({ phase: next, seconds: left });
            },
            async select(selection, at) {
                get().tick(at);
                const { phase, question } = get();
                if (phase !== "answering" || !question?.answers.some(({ id }) => id === selection.answerId)) return;
                const current = revision;
                set({ phase: "submitting", selectedAnswerId: selection.answerId });
                try {
                    const result = await repository.submit(question.id, selection);
                    if (current === revision) {
                        set((state) => ({
                            phase: "feedback",
                            correct: result.correct,
                            score: state.score + result.score,
                            lives: Math.max(0, state.lives - Number(!result.correct)),
                        }));
                    }
                } catch {
                    if (current === revision) set({ phase: "failed" });
                }
            },
            reset() {
                revision++;
                questions = [];
                set(initial);
            },
        };
    });
}
