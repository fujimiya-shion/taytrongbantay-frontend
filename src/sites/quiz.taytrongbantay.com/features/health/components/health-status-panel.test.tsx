// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import type { ReactNode } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { HealthState, HealthStatus } from "@/sites/quiz.taytrongbantay.com/entities/health-status.entity";
import { EntityMapper } from "@/lib/mapping/entity.mapper";
import { ApiResult } from "@/lib/http/api-result";
import messages from "@/i18n/messages/vi";

const check = vi.fn();
vi.mock("@/sites/quiz.taytrongbantay.com/ioc/client", () => ({ resolveQuizClient: () => ({ check }) }));

const { HealthStatusPanel } = await import("./health-status-panel");

const statusOf = (state: HealthState) =>
    EntityMapper.toEntity(HealthStatus, {
        status: state,
        http_status: state === HealthState.Up ? 200 : 503,
        latency_ms: 25,
        checked_at: "2026-12-11T01:02:03Z",
    });

function wrap(children: ReactNode) {
    return (
        <NextIntlClientProvider locale="vi" messages={messages} timeZone="Asia/Ho_Chi_Minh">
            {children}
        </NextIntlClientProvider>
    );
}

afterEach(cleanup);

describe("HealthStatusPanel", () => {
    it("hiển thị dữ liệu SSR (Serialized) và cập nhật khi bấm kiểm tra lại", async () => {
        check.mockResolvedValue(ApiResult.success(statusOf(HealthState.Down)));
        render(wrap(<HealthStatusPanel initialStatus={statusOf(HealthState.Up).serialize()} initialErrorCode={null} />));

        expect(screen.getByText(messages.quiz.health.state.up)).toBeTruthy();
        expect(screen.getByText(messages.quiz.health.source.server)).toBeTruthy();

        fireEvent.click(screen.getByRole("button", { name: messages.quiz.health.actions.refresh }));

        await waitFor(() => expect(screen.getByText(messages.quiz.health.state.down)).toBeTruthy());
        expect(screen.getByText(messages.quiz.health.source.client)).toBeTruthy();
    });

    it("hiển thị thông báo lỗi i18n theo mã lỗi", () => {
        render(wrap(<HealthStatusPanel initialStatus={null} initialErrorCode="GATEWAY_FORBIDDEN" />));
        expect(screen.getByText(messages.errors.GATEWAY_FORBIDDEN)).toBeTruthy();
    });
});
