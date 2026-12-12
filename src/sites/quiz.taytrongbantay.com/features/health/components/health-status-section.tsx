import "server-only";

import { connection } from "next/server";

import { QUIZ_TOKENS } from "../../../ioc/tokens";
import { resolveQuizServer } from "../../../ioc/server";

import { HealthStatusPanel } from "./health-status-panel";

/**
 * Server Component: lấy dữ liệu qua repository (server container → FetchHttpClient → backend trực tiếp),
 * rồi chuyển xuống client component dưới dạng `Serialized` — không truyền entity/class qua ranh giới RSC.
 */
export async function HealthStatusSection() {
    await connection(); // dữ liệu theo từng request, không prerender

    const result = await resolveQuizServer(QUIZ_TOKENS.HealthRepository).check();

    return (
        <HealthStatusPanel
            initialStatus={result.ok ? result.data.serialize() : null}
            initialErrorCode={result.ok ? null : result.error.code}
        />
    );
}
