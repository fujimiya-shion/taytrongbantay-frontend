import { Field } from "@/lib/mapping/field.decorator";

import { BaseEntity } from "@/lib/mapping/base.entity";

export const HealthState = {
    Up: "up",
    Down: "down",
} as const;

export type HealthState = (typeof HealthState)[keyof typeof HealthState];

/** Trạng thái backend tại một thời điểm, đo từ phía frontend. */
export class HealthStatus extends BaseEntity {
    @Field("status", { type: String })
    state!: HealthState;

    /** HTTP status backend trả về; `null` khi không kết nối được. */
    @Field("http_status", { type: Number })
    httpStatus!: number | null;

    @Field("latency_ms", { type: Number })
    latencyMs!: number | null;

    @Field("checked_at", { type: Date })
    checkedAt!: Date;

    get isUp(): boolean {
        return this.state === HealthState.Up;
    }
}
