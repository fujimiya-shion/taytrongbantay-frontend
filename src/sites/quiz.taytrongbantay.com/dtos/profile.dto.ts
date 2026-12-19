/** Body gửi lên `PUT /profile` — khớp `UpdateProfileRequest` của backend (#106). */
export interface UpdateProfileRequest {
    full_name: string;
    church_id: number | null;
    church_other: string | null;
    birth_date: string;
}

/** Body gửi lên `PUT /auth/change-password` — khớp `ChangePasswordRequest` của backend (#106). */
export interface ChangePasswordRequest {
    current_password: string;
    password: string;
    password_confirmation: string;
}
