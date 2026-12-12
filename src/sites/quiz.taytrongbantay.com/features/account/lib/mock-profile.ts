import { AccountType } from "./account-type";
import type { ChurchSelection } from "./church-selection";

/** DỮ LIỆU GIẢ cho trang hồ sơ khi chưa có API (#16). Xóa khi nối `GET /api/v1/me`. */
export interface MockProfile {
    fullName: string;
    email: string;
    accountType: AccountType;
    church: ChurchSelection;
    churchName: string;
    birthDate: string;
}

export const MOCK_PROFILE: MockProfile = {
    fullName: "Nguyễn Văn An",
    email: "an.nguyen@example.com",
    accountType: AccountType.Youth,
    church: { churchId: 1, churchOther: null },
    churchName: "Hội thánh Mẫu An Phú",
    birthDate: "15/08/2012",
};
