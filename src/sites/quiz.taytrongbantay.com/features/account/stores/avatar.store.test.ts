import { describe, expect, it, vi } from "vitest";
import { createStore } from "zustand/vanilla";

import { ApiErrorCode, ApiException } from "@/lib/http/api-exception";
import { ApiResult } from "@/lib/http/api-result";
import type { IAccountRepository } from "@/sites/quiz.taytrongbantay.com/repositories/account/account.repository.interface";
import { MockAccountRepository } from "@/sites/quiz.taytrongbantay.com/repositories/account/mock-account.repository";

import { avatarStoreCreator } from "./avatar.store";

const MB = 1024 * 1024;

function fileOf(name: string, type: string, size: number): File {
    const file = new File(["x"], name, { type });
    Object.defineProperty(file, "size", { value: size });
    return file;
}

function setup(repository: Pick<IAccountRepository, "updateAvatar" | "removeAvatar"> = new MockAccountRepository()) {
    const onAccountChanged = vi.fn();
    const store = createStore(avatarStoreCreator(() => repository, onAccountChanged));
    return { store, onAccountChanged, repository };
}

describe("avatar store", () => {
    it("AC1: tải PNG 1 MB → gọi API, báo tài khoản mới có avatarUrl", async () => {
        const { store, onAccountChanged } = setup();

        const account = await store.getState().upload(fileOf("me.png", "image/png", 1 * MB));

        expect(account?.avatarUrl).toBeTruthy();
        expect(onAccountChanged).toHaveBeenCalledWith(account);
        expect(store.getState()).toMatchObject({ uploading: false, error: null, fileProblem: null });
    });

    it.each([
        ["5 MB", fileOf("big.jpg", "image/jpeg", 5 * MB), "size"],
        ["PDF", fileOf("cv.pdf", "application/pdf", 100), "type"],
    ])("AC2: %s bị chặn ở trình duyệt, không gọi API, ảnh cũ giữ nguyên", async (_label, file, problem) => {
        const repository = { updateAvatar: vi.fn(), removeAvatar: vi.fn() };
        const { store, onAccountChanged } = setup(repository);

        expect(await store.getState().upload(file)).toBeNull();

        expect(store.getState().fileProblem).toBe(problem);
        expect(repository.updateAvatar).not.toHaveBeenCalled();
        expect(onAccountChanged).not.toHaveBeenCalled();
    });

    it("AC2: backend từ chối (422) → giữ lỗi, không đổi tài khoản", async () => {
        const error = ApiException.fromResponse(422, { errors: { avatar: ["unreadable"] } });
        const repository = { updateAvatar: vi.fn().mockResolvedValue(ApiResult.failure(error)), removeAvatar: vi.fn() };
        const { store, onAccountChanged } = setup(repository);

        expect(await store.getState().upload(fileOf("me.png", "image/png", 1 * MB))).toBeNull();

        expect(store.getState().error).toBe(error);
        expect(store.getState().uploading).toBe(false);
        expect(onAccountChanged).not.toHaveBeenCalled();
    });

    it("remove: gỡ ảnh → tài khoản không còn avatarUrl", async () => {
        const { store, onAccountChanged } = setup();
        await store.getState().upload(fileOf("me.png", "image/png", 1 * MB));

        const account = await store.getState().remove();

        expect(account?.avatarUrl).toBeNull();
        expect(onAccountChanged).toHaveBeenLastCalledWith(account);
        expect(store.getState().removing).toBe(false);
    });

    it("remove lỗi → error; clearError và reset xóa trạng thái", async () => {
        const error = new ApiException({ code: ApiErrorCode.Network });
        const repository = { updateAvatar: vi.fn(), removeAvatar: vi.fn().mockResolvedValue(ApiResult.failure(error)) };
        const { store } = setup(repository);

        expect(await store.getState().remove()).toBeNull();
        expect(store.getState().error).toBe(error);

        store.getState().clearError();
        expect(store.getState().error).toBeNull();

        store.getState().check(fileOf("a.gif", "image/gif", 1));
        store.getState().reset();
        expect(store.getState()).toMatchObject({ uploading: false, removing: false, fileProblem: null, error: null });
    });

    it("không gửi hai request cùng lúc", async () => {
        let resolve!: (value: unknown) => void;
        const repository = {
            updateAvatar: vi.fn().mockReturnValue(new Promise((r) => (resolve = r))),
            removeAvatar: vi.fn(),
        };
        const { store } = setup(repository);
        const file = fileOf("me.png", "image/png", 1 * MB);

        const first = store.getState().upload(file);
        expect(await store.getState().upload(file)).toBeNull();
        expect(await store.getState().remove()).toBeNull();
        resolve(ApiResult.failure(new ApiException({ code: ApiErrorCode.Network })));
        await first;

        expect(repository.updateAvatar).toHaveBeenCalledTimes(1);
        expect(repository.removeAvatar).not.toHaveBeenCalled();
    });
});
