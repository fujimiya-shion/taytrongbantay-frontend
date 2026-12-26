import type { PlayAssignment } from "./game-preview.repository.interface";

export const previewAssignment: PlayAssignment = {
    timeMs: 15000,
    lives: 2,
    shuffleQuestions: true,
    shuffleAnswers: true,
    questions: [
        { id: "arithmetic", prompt: "2 + 2 bằng bao nhiêu?", answers: [{ id: "a", label: "4" }, { id: "b", label: "5" }] },
        { id: "arithmetic-tf", prompt: "3 + 2 = 6", answers: [{ id: "true", label: "Đúng" }, { id: "false", label: "Sai" }] },
        { id: "arithmetic-ab", prompt: "Số nào lớn hơn 8?", answers: [{ id: "a", label: "7" }, { id: "b", label: "9" }] },
    ],
};

export const fingerCountAssignment: PlayAssignment = {
    ...previewAssignment,
    questions: [
        { id: "finger-add", prompt: "3 + 4 bằng bao nhiêu?", answers: [
            { id: "five", label: "5" }, { id: "six", label: "6" }, { id: "seven", label: "7" }, { id: "eight", label: "8" },
        ] },
        { id: "finger-shapes", prompt: "Hình tam giác có mấy cạnh?", answers: [
            { id: "one", label: "1" }, { id: "two", label: "2" }, { id: "three", label: "3" }, { id: "four", label: "4" },
        ] },
        { id: "finger-even", prompt: "Số nào dưới đây là số chẵn?", answers: [
            { id: "three", label: "3" }, { id: "five", label: "5" }, { id: "seven", label: "7" }, { id: "eight", label: "8" },
        ] },
    ],
};
