import { describe, expect, it } from "vitest";

import { Container, createToken } from "./container";
import { bindDataSource } from "./data-source";

describe("bindDataSource", () => {
    const Source = createToken<{ name: string }>("Source");
    const factories = { api: () => ({ name: "api" }), mock: () => ({ name: "mock" }) };

    it("bind đúng cài đặt theo nguồn dữ liệu", () => {
        expect(bindDataSource(new Container(), Source, "api", factories).resolve(Source).name).toBe("api");
        expect(bindDataSource(new Container(), Source, "mock", factories).resolve(Source).name).toBe("mock");
    });
});
