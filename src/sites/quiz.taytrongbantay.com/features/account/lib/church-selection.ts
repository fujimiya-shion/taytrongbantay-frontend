/**
 * Giá trị của ô chọn Hội thánh — khớp body backend: chọn từ danh sách (`church_id`) HOẶC nhập tên khác (`church_other`).
 * `churchOther !== null` nghĩa là đang ở chế độ "Khác".
 */
export interface ChurchSelection {
    churchId: number | null;
    churchOther: string | null;
}

export const EMPTY_CHURCH_SELECTION: ChurchSelection = { churchId: null, churchOther: null };

export function isChurchSelectionComplete(selection: ChurchSelection | undefined | null): boolean {
    if (!selection) return false;
    if (selection.churchOther !== null) return selection.churchOther.trim().length > 0;
    return selection.churchId !== null;
}
