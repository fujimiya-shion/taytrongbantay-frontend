import "reflect-metadata";

import type { FieldTransformer } from "./transformers";

/** Kiểu nguyên thủy mapper biết ép kiểu. */
export type PrimitiveType = StringConstructor | NumberConstructor | BooleanConstructor | DateConstructor;

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type EntityClass<E = unknown> = new (...args: any[]) => E;

export interface FieldOptions {
    /** Kiểu đích. Bỏ trống thì lấy từ `design:type` (emitDecoratorMetadata). */
    type?: PrimitiveType;
    /** Tự chuyển đổi giá trị thay cho ép kiểu mặc định (vd ngày `d/m/Y` của backend). */
    transformer?: FieldTransformer;
    /** Giá trị khi dữ liệu nguồn thiếu (`undefined`/`null`). Mặc định: `null`. */
    defaultValue?: unknown;
}

export interface NestedOptions {
    array?: boolean;
}

export type FieldMetadata =
    | {
            kind: "field";
            property: string;
            source: string;
            type?: PrimitiveType;
            transformer?: FieldTransformer;
            defaultValue: unknown;
        }
    | {
            kind: "nested";
            property: string;
            source: string;
            entity: () => EntityClass;
            array: boolean;
            defaultValue: unknown;
        };

const FIELDS_KEY = Symbol("ttbt:entity:fields");

function addField(target: object, meta: FieldMetadata): void {
    const ctor = target.constructor;
    const own: FieldMetadata[] = Reflect.getOwnMetadata(FIELDS_KEY, ctor) ?? [];
    Reflect.defineMetadata(FIELDS_KEY, [...own.filter((f) => f.property !== meta.property), meta], ctor);
}

/**
 * Khai báo một thuộc tính của entity được map từ dữ liệu API.
 * @param source tên key trong JSON backend (snake_case). Bỏ trống = trùng tên thuộc tính.
 *
 * @example
 *   @Field("full_name") fullName!: string;
 *   @Field("checked_at", { type: Date }) checkedAt!: Date;
 *   @Field("birth_date", { transformer: dmyDate }) birthDate!: Date | null;
 */
export function Field(source?: string, options: FieldOptions = {}): PropertyDecorator {
    return (target, propertyKey) => {
        const property = String(propertyKey);
        const designType = Reflect.getMetadata("design:type", target, propertyKey) as unknown;
        const inferred = isPrimitiveType(designType) ? designType : undefined;

        addField(target, {
            kind: "field",
            property,
            source: source ?? property,
            type: options.type ?? inferred,
            transformer: options.transformer,
            defaultValue: options.defaultValue ?? null,
        });
    };
}

/**
 * Khai báo thuộc tính là entity lồng (hoặc mảng entity).
 * @example @Nested(() => Role, "roles", { array: true }) roles!: Role[];
 */
export function Nested(entity: () => EntityClass, source?: string, options: NestedOptions = {}): PropertyDecorator {
    return (target, propertyKey) => {
        const property = String(propertyKey);
        addField(target, {
            kind: "nested",
            property,
            source: source ?? property,
            entity,
            array: options.array ?? false,
            defaultValue: options.array ? [] : null,
        });
    };
}

/** Toàn bộ field của class, gồm cả field khai báo ở class cha. */
export function getFieldMetadata(ctor: EntityClass): FieldMetadata[] {
    const chain: FieldMetadata[][] = [];
    let current: unknown = ctor;

    while (typeof current === "function" && current !== Object && current !== Function.prototype) {
        const own: FieldMetadata[] | undefined = Reflect.getOwnMetadata(FIELDS_KEY, current);
        if (own) chain.unshift(own);
        current = Object.getPrototypeOf(current);
    }

    const byProperty = new Map<string, FieldMetadata>();
    for (const fields of chain) {
        for (const field of fields) byProperty.set(field.property, field);
    }
    return [...byProperty.values()];
}

function isPrimitiveType(value: unknown): value is PrimitiveType {
    return value === String || value === Number || value === Boolean || value === Date;
}
