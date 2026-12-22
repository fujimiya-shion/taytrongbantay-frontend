import { BaseEntity } from "@/lib/mapping/base.entity";
import { Field } from "@/lib/mapping/field.decorator";

/** Kết quả `GET /auth/email/verify/...` (backend Identity `AuthController::verifyEmail`). */
export class EmailVerification extends BaseEntity {
    @Field("email", { type: String })
    email!: string;

    @Field("email_verified_at", { type: Date })
    emailVerifiedAt!: Date | null;

    /** `true` khi email đã được xác thực từ trước (mở lại link cũ) — vẫn coi là thành công. */
    @Field("already_verified", { type: Boolean })
    alreadyVerified!: boolean;
}
