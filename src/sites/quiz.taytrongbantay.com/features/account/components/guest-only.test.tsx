// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const hasAuthSession = vi.fn<() => Promise<boolean>>();
vi.mock("@/server/security/auth-cookie-reader", () => ({ hasAuthSession }));

const REDIRECT_ERROR = new Error("NEXT_REDIRECT");
const redirect = vi.fn((url: string): never => {
    void url;
    throw REDIRECT_ERROR;
});
vi.mock("next/navigation", () => ({ redirect }));

const { GuestOnly } = await import("./guest-only");

beforeEach(() => {
    hasAuthSession.mockReset();
    redirect.mockClear();
});
afterEach(cleanup);

describe("GuestOnly (#68)", () => {
    it("đã có phiên đăng nhập: chuyển hướng về /profile và không render children", async () => {
        hasAuthSession.mockResolvedValue(true);

        await expect(GuestOnly({ children: <div>guest content</div> })).rejects.toBe(REDIRECT_ERROR);
        expect(redirect).toHaveBeenCalledWith("/profile");
    });

    it("đã có phiên đăng nhập với redirectTo tùy chỉnh: chuyển hướng tới đích được chỉ định", async () => {
        hasAuthSession.mockResolvedValue(true);

        await expect(GuestOnly({ children: <div>guest content</div>, redirectTo: "/" })).rejects.toBe(REDIRECT_ERROR);
        expect(redirect).toHaveBeenCalledWith("/");
    });

    it("chưa có phiên đăng nhập: không chuyển hướng và render children", async () => {
        hasAuthSession.mockResolvedValue(false);

        const element = await GuestOnly({ children: <div>guest content</div> });
        render(element);

        expect(redirect).not.toHaveBeenCalled();
        expect(screen.getByText("guest content")).toBeTruthy();
    });
});
