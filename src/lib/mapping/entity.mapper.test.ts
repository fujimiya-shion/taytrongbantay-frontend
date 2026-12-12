import { describe, expect, it } from "vitest";

import { BaseEntity } from "@/lib/mapping/base.entity";

import { EntityMapper } from "./entity.mapper";
import { Field, Nested } from "./field.decorator";
import { dmyDate } from "./transformers";

class Role extends BaseEntity {
    @Field("role_name") name!: string;
}

class Person extends BaseEntity {
    @Field() id!: number;
    @Field("full_name") fullName!: string;
    @Field("is_active", { type: Boolean }) isActive!: boolean;
    @Field("created_at", { type: Date }) createdAt!: Date | null;
    @Field("birth_date", { transformer: dmyDate }) birthDate!: Date | null;
    @Field("score", { type: Number, defaultValue: 0 }) score!: number;
    @Nested(() => Role, "roles", { array: true }) roles!: Role[];
    @Nested(() => Role, "main_role") mainRole!: Role | null;
}

class Admin extends Person {
    @Field("level") level!: number;
}

const raw = {
    id: "7",
    full_name: "Nguyễn Văn A",
    is_active: 1,
    created_at: "2026-12-01T10:00:00.000Z",
    birth_date: "25/12/2000",
    score: null,
    roles: [{ role_name: "youth" }, "rác"],
    main_role: { role_name: "mentor" },
};

describe("EntityMapper", () => {
    it("map snake_case → thuộc tính, ép kiểu theo metadata", () => {
        const person = EntityMapper.toEntity(Person, raw);

        expect(person).toBeInstanceOf(Person);
        expect(person.id).toBe(7); // design:type Number
        expect(person.fullName).toBe("Nguyễn Văn A");
        expect(person.isActive).toBe(true);
        expect(person.createdAt).toEqual(new Date("2026-12-01T10:00:00.000Z"));
        expect(person.birthDate).toEqual(new Date(2000, 11, 25));
        expect(person.score).toBe(0);
        expect(person.roles).toHaveLength(1);
        expect(person.roles[0]).toBeInstanceOf(Role);
        expect(person.mainRole?.name).toBe("mentor");
    });

    it("thiếu field → giá trị mặc định, ngày sai → null", () => {
        const person = EntityMapper.toEntity(Person, { created_at: "không phải ngày", birth_date: "31/02/2000" });

        expect(person.fullName).toBeNull();
        expect(person.createdAt).toBeNull();
        expect(person.birthDate).toBeNull();
        expect(person.roles).toEqual([]);
        expect(person.mainRole).toBeNull();
    });

    it("kế thừa field của class cha", () => {
        const admin = EntityMapper.toEntity(Admin, { ...raw, level: "3" });
        expect(admin.fullName).toBe("Nguyễn Văn A");
        expect(admin.level).toBe(3);
    });

    it("toPlain trả về key backend", () => {
        const plain = EntityMapper.toPlain(EntityMapper.toEntity(Person, raw));
        expect(plain).toMatchObject({
            full_name: "Nguyễn Văn A",
            birth_date: "25/12/2000",
            created_at: "2026-12-01T10:00:00.000Z",
            roles: [{ role_name: "youth" }],
        });
    });

    it("serialize → JSON thuần, deserialize dựng lại entity giống hệt", () => {
        const person = EntityMapper.toEntity(Person, raw);
        const serialized = person.serialize();

        expect(JSON.parse(JSON.stringify(serialized))).toEqual(serialized);
        expect(serialized).toMatchObject({ fullName: "Nguyễn Văn A", createdAt: "2026-12-01T10:00:00.000Z" });

        const restored = EntityMapper.deserialize(Person, serialized);
        expect(restored).toBeInstanceOf(Person);
        expect(restored).toEqual(person);
    });

    it("toEntityList bỏ qua phần tử không phải object", () => {
        expect(EntityMapper.toEntityList(Role, [{ role_name: "a" }, null, 1])).toHaveLength(1);
        expect(EntityMapper.toEntityList(Role, "x")).toEqual([]);
    });
});
