import { describe, expect, it } from "vitest";

import { EntityMapper } from "@/lib/mapping/entity.mapper";

import { Account, AccountStatus, AccountType } from "./account.entity";
import { Church, ChurchLevel } from "./church.entity";

describe("Church", () => {
    it("map JSON backend (snake_case) sang entity", () => {
        const church = EntityMapper.toEntity(Church, {
            id: 7,
            name: "Hội thánh A",
            level: "hoi_nhanh",
            parent_id: 3,
            province: "Cần Thơ",
            ward: null,
        });
        expect(church).toMatchObject({ id: 7, name: "Hội thánh A", level: ChurchLevel.HoiNhanh, parentId: 3, province: "Cần Thơ", ward: null });
    });
});

describe("Account", () => {
    const json = {
        id: 1,
        full_name: "Nguyễn Văn An",
        email: "an@example.com",
        account_type: "youth",
        church_id: null,
        church_other: "Hội thánh X",
        birth_date: "15/08/2012",
        status: "active",
        avatar_url: null,
    };

    it("map UserResource, birth_date d/m/Y → Date", () => {
        const account = EntityMapper.toEntity(Account, json);
        expect(account.accountType).toBe(AccountType.Youth);
        expect(account.status).toBe(AccountStatus.Active);
        expect(account.churchId).toBeNull();
        expect(account.birthDate).toEqual(new Date(2012, 7, 15));
    });

    it("avatar_url: null khi chưa có ảnh, giữ nguyên URL khi có", () => {
        expect(EntityMapper.toEntity(Account, json).avatarUrl).toBeNull();
        const url = "https://media.example.com/avatars/1.webp";
        expect(EntityMapper.toEntity(Account, { ...json, avatar_url: url }).avatarUrl).toBe(url);
    });

    it("round-trip serialize / deserialize (Server → Client)", () => {
        const account = EntityMapper.toEntity(Account, json);
        const restored = EntityMapper.deserialize(Account, account.serialize());
        expect(restored.birthDate).toEqual(account.birthDate);
        expect(EntityMapper.toPlain(restored)).toEqual(json);
    });
});
