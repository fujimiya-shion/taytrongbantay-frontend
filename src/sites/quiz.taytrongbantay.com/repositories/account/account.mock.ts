/** Dữ liệu GIẢ cho `MockAccountRepository` — đúng dạng `UserResource` của backend (snake_case, birth_date d/m/Y). */
export const ACCOUNT_FIXTURE = {
    id: 1,
    full_name: "Nguyễn Văn An",
    email: "an.nguyen@example.com",
    account_type: "youth",
    church_id: 1,
    church_other: null,
    birth_date: "15/08/2012",
    status: "active",
    avatar_url: null as string | null,
};
