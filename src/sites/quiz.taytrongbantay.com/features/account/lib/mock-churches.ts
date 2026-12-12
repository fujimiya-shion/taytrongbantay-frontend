/**
 * DỮ LIỆU GIẢ cho ô chọn Hội thánh khi chưa nối API (`GET /api/v1/churches`, `GET /provinces` — #17).
 * Tên là dữ liệu mẫu, không phải danh bạ thật. Xóa file này khi #17 nối API.
 */
export type ChurchLevel = "chi_hoi" | "hoi_nhanh" | "diem_nhom";

export interface MockChurch {
    id: number;
    name: string;
    level: ChurchLevel;
    province: string;
}

export const MOCK_PROVINCES = ["TP. Hồ Chí Minh", "Đồng Nai", "Bình Dương", "Cần Thơ", "Lâm Đồng"] as const;

export const MOCK_CHURCHES: readonly MockChurch[] = [
    { id: 1, name: "Hội thánh Mẫu An Phú", level: "chi_hoi", province: "TP. Hồ Chí Minh" },
    { id: 2, name: "Hội thánh Mẫu Bình Thạnh", level: "chi_hoi", province: "TP. Hồ Chí Minh" },
    { id: 3, name: "Hội thánh Mẫu Thủ Đức", level: "hoi_nhanh", province: "TP. Hồ Chí Minh" },
    { id: 4, name: "Hội thánh Mẫu Biên Hòa", level: "chi_hoi", province: "Đồng Nai" },
    { id: 5, name: "Hội thánh Mẫu Long Khánh", level: "diem_nhom", province: "Đồng Nai" },
    { id: 6, name: "Hội thánh Mẫu Thủ Dầu Một", level: "chi_hoi", province: "Bình Dương" },
    { id: 7, name: "Hội thánh Mẫu Ninh Kiều", level: "chi_hoi", province: "Cần Thơ" },
    { id: 8, name: "Hội thánh Mẫu Đà Lạt", level: "hoi_nhanh", province: "Lâm Đồng" },
];
