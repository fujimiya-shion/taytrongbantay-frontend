import { fileURLToPath } from "node:url";

import { defineConfig } from "vitest/config";

export default defineConfig({
    resolve: {
        alias: {
            "@": fileURLToPath(new URL("./src/", import.meta.url)),
            // `server-only` ném lỗi ngoài môi trường react-server; trong test thay bằng module rỗng.
            "server-only": fileURLToPath(new URL("./tests/stubs/server-only.ts", import.meta.url)),
        },
    },
    test: {
        environment: "node",
        include: ["**/*.test.{ts,tsx}"],
        exclude: ["node_modules/**", ".next/**", "deploy/**"],
        setupFiles: ["./tests/setup.ts"],
    },
});
