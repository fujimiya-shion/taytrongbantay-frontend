import { EntityMapper } from "@/lib/mapping/entity.mapper";
import type { Serializable, Serialized } from "@/lib/serialization/serializable";

/**
 * Base của mọi entity. Thuộc tính khai báo bằng `@Field` / `@Nested` (lib/mapping/field.decorator).
 * Entity mặc định Serializable: `entity.serialize()` ở server, `EntityMapper.deserialize(Cls, data)` ở client.
 */
export abstract class BaseEntity implements Serializable<BaseEntity> {
    serialize(): Serialized<this> {
        return EntityMapper.serialize(this);
    }
}
