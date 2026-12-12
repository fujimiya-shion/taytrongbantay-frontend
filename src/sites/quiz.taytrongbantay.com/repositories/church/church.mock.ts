/**
 * Dữ liệu GIẢ cho `MockChurchRepository` — viết đúng dạng JSON backend (snake_case) để vẫn đi qua `EntityMapper`.
 * Tên là dữ liệu mẫu, không phải danh bạ thật.
 */
export const CHURCH_FIXTURES = [
    { id: 1, name: "Hội thánh Mẫu An Phú", level: "chi_hoi", parent_id: null, province: "TP. Hồ Chí Minh", ward: "An Phú" },
    { id: 2, name: "Hội thánh Mẫu Bình Thạnh", level: "chi_hoi", parent_id: null, province: "TP. Hồ Chí Minh", ward: "Bình Thạnh" },
    { id: 3, name: "Hội thánh Mẫu Thủ Đức", level: "hoi_nhanh", parent_id: 1, province: "TP. Hồ Chí Minh", ward: "Thủ Đức" },
    { id: 4, name: "Hội thánh Mẫu Biên Hòa", level: "chi_hoi", parent_id: null, province: "Đồng Nai", ward: "Biên Hòa" },
    { id: 5, name: "Hội thánh Mẫu Long Khánh", level: "diem_nhom", parent_id: 4, province: "Đồng Nai", ward: "Long Khánh" },
    { id: 6, name: "Hội thánh Mẫu Thủ Dầu Một", level: "chi_hoi", parent_id: null, province: "Bình Dương", ward: "Thủ Dầu Một" },
    { id: 7, name: "Hội thánh Mẫu Ninh Kiều", level: "chi_hoi", parent_id: null, province: "Cần Thơ", ward: "Ninh Kiều" },
    { id: 8, name: "Hội thánh Mẫu Đà Lạt", level: "hoi_nhanh", parent_id: null, province: "Lâm Đồng", ward: "Đà Lạt" },
];

export const PROVINCE_FIXTURES = ["TP. Hồ Chí Minh", "Đồng Nai", "Bình Dương", "Cần Thơ", "Lâm Đồng"];
