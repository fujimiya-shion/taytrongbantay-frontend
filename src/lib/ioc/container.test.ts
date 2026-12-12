import { describe, expect, it } from "vitest";

import { Container, createToken } from "./container";

describe("Container", () => {
    const Counter = createToken<{ value: number }>("Counter");

    it("singleton mặc định, transient tạo mới mỗi lần", () => {
        let created = 0;
        const singleton = new Container().bind(Counter, () => ({ value: ++created }));
        expect(singleton.resolve(Counter)).toBe(singleton.resolve(Counter));

        const transient = new Container().bind(Counter, () => ({ value: ++created }), "transient");
        expect(transient.resolve(Counter)).not.toBe(transient.resolve(Counter));
    });

    it("factory nhận container để resolve phụ thuộc", () => {
        const Doubled = createToken<number>("Doubled");
        const container = new Container().bind(Counter, () => ({ value: 21 })).bind(Doubled, (c) => c.resolve(Counter).value * 2);
        expect(container.resolve(Doubled)).toBe(42);
    });

    it("báo lỗi rõ ràng khi thiếu binding", () => {
        expect(() => new Container().resolve(Counter)).toThrow("IoC: no binding for Counter");
    });
});
