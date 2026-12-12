/** Mã phòng: đúng 6 ký tự chữ / số (BRD §4.2). Người dùng gõ thường hoặc có khoảng trắng → chuẩn hóa về chữ hoa. */
export const ROOM_CODE_LENGTH = 6;

export function normalizeRoomCode(value: string): string {
    return value.replace(/[^0-9a-z]/gi, "").toUpperCase().slice(0, ROOM_CODE_LENGTH);
}

export function isValidRoomCode(value: string): boolean {
    return new RegExp(`^[0-9A-Z]{${ROOM_CODE_LENGTH}}$`).test(value);
}
