import type { JsonObject, JsonValue, Serialized } from "@/lib/serialization/serializable";

import { type EntityClass, type FieldMetadata, getFieldMetadata } from "./field.decorator";

/**
 * `source`: key theo backend (snake_case) — dùng khi đọc response / dựng request body.
 * `property`: key theo tên thuộc tính entity — dùng cho Serialized (server → client).
 */
type KeyMode = "source" | "property";

function isRecord(value: unknown): value is Record<string, unknown> {
    return !!value && typeof value === "object" && !Array.isArray(value);
}

function cloneDefault(value: unknown): unknown {
    return Array.isArray(value) ? [...value] : value;
}

function convertPrimitive(field: Extract<FieldMetadata, { kind: "field" }>, raw: unknown): unknown {
    if (raw === undefined || raw === null) return cloneDefault(field.defaultValue);
    if (field.transformer) return field.transformer.toEntity(raw);

    switch (field.type) {
        case Date: {
            const date = raw instanceof Date ? raw : new Date(raw as string | number);
            return Number.isNaN(date.getTime()) ? cloneDefault(field.defaultValue) : date;
        }
        case Number: {
            const num = typeof raw === "number" ? raw : Number(raw);
            return Number.isFinite(num) ? num : cloneDefault(field.defaultValue);
        }
        case Boolean:
            return raw === true || raw === 1 || raw === "1" || raw === "true";
        case String:
            return String(raw);
        default:
            return raw;
    }
}

function toEntity<E>(ctor: EntityClass<E>, plain: unknown, mode: KeyMode): E {
    const instance = new ctor();
    const source = isRecord(plain) ? plain : {};

    for (const field of getFieldMetadata(ctor)) {
        const raw = source[mode === "source" ? field.source : field.property];
        let value: unknown;

        if (field.kind === "nested") {
            const nestedCtor = field.entity();
            if (field.array) {
                value = Array.isArray(raw) ? raw.filter(isRecord).map((item) => toEntity(nestedCtor, item, mode)) : [];
            } else {
                value = isRecord(raw) ? toEntity(nestedCtor, raw, mode) : null;
            }
        } else {
            value = convertPrimitive(field, raw);
        }

        (instance as Record<string, unknown>)[field.property] = value;
    }

    return instance;
}

function valueToPlain(field: FieldMetadata, value: unknown, mode: KeyMode): JsonValue {
    if (value === undefined || value === null) return field.kind === "nested" && field.array ? [] : null;
    if (field.kind === "nested") {
        return Array.isArray(value)
            ? value.map((item) => toPlain(item as object, mode))
            : toPlain(value as object, mode);
    }
    if (field.transformer) return field.transformer.toPlain(value);
    if (value instanceof Date) return value.toISOString();
    return value as JsonValue;
}

function toPlain(entity: object, mode: KeyMode): JsonObject {
    const result: JsonObject = {};
    for (const field of getFieldMetadata(entity.constructor as EntityClass)) {
        const key = mode === "source" ? field.source : field.property;
        result[key] = valueToPlain(field, (entity as Record<string, unknown>)[field.property], mode);
    }
    return result;
}

export const EntityMapper = {
    /** JSON backend → entity. */
    toEntity<E>(ctor: EntityClass<E>, plain: unknown): E {
        return toEntity(ctor, plain, "source");
    },

    /** Mảng JSON backend → mảng entity (bỏ qua phần tử không phải object). */
    toEntityList<E>(ctor: EntityClass<E>, plain: unknown): E[] {
        return Array.isArray(plain) ? plain.filter(isRecord).map((item) => toEntity(ctor, item, "source")) : [];
    },

    /** Entity → JSON theo key backend (dùng làm request body). */
    toPlain(entity: object): JsonObject {
        return toPlain(entity, "source");
    },

    /** Entity → `Serialized<E>` để truyền từ Server Component xuống Client Component. */
    serialize<E extends object>(entity: E): Serialized<E> {
        return toPlain(entity, "property") as Serialized<E>;
    },

    /** `Serialized<E>` → entity (gọi ở Client Component). */
    deserialize<E>(ctor: EntityClass<E>, serialized: Serialized<E>): E {
        return toEntity(ctor, serialized, "property");
    },
};
