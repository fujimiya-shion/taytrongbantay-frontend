/**
 * Ranh giới Server Component → Client Component.
 *
 * React chỉ truyền được dữ liệu JSON thuần qua ranh giới RSC (không class, không Date, không function).
 * Entity muốn đi từ server xuống client phải implement `Serializable<E>` và được truyền dưới dạng
 * `Serialized<E>`. Kiểu `Serialized<E>` mang "brand" của entity nên:
 *   - props client component khai báo `Serialized<User>` sẽ KHÔNG nhận nhầm một instance `User`;
 *   - không thể truyền `Serialized<Course>` vào chỗ cần `Serialized<User>`.
 * Phía client dựng lại entity bằng `deserialize(EntityClass, serialized)` (lib/mapping).
 */

export type JsonPrimitive = string | number | boolean | null;
export type JsonValue = JsonPrimitive | JsonValue[] | JsonObject;
export type JsonObject = { [key: string]: JsonValue };

declare const SERIALIZED_ENTITY: unique symbol;

/** Dữ liệu JSON thuần của entity `E`, đã sẵn sàng đi qua ranh giới RSC. Brand chỉ tồn tại ở type-level. */
export type Serialized<E> = JsonObject & { readonly [SERIALIZED_ENTITY]: E };

export interface Serializable<E> {
    serialize(): Serialized<E>;
}
