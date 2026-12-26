import { expect, it, vi } from "vitest";

import { MockGamePreviewRepository } from "./mock-game-preview.repository";

it("scores only known preview questions and blocks use in production", async () => {
    const repository = new MockGamePreviewRepository();
    expect(await repository.submit("arithmetic", "a")).toMatchObject({ ok: true, data: { correct: true, score: 1 } });
    expect(await repository.submit("arithmetic", "b")).toMatchObject({ ok: true, data: { correct: false, score: 0 } });
    expect(await repository.submit("toString", "a")).toMatchObject({ ok: false });
    vi.stubEnv("NODE_ENV", "production");
    try {
        expect(await repository.submit("arithmetic", "a")).toMatchObject({ ok: false });
    } finally {
        vi.unstubAllEnvs();
    }
});
