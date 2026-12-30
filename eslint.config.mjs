import { readdirSync } from "node:fs";

import stylistic from "@stylistic/eslint-plugin";
import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

/** Mỗi thư mục trong src/sites là một site (tên = domain). */
const SITES = readdirSync(new URL("./src/sites", import.meta.url), { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name);

const AXIOS = {
    name: "axios",
    message: "Dùng HttpClient qua IoC (resolveClient/resolveServer hoặc resolver của site), không import axios trực tiếp.",
};

/** Cấm import theo tầng: app → sites → shared → lib / server (lib không phụ thuộc gì trong src ngoài lib). */
const forbid = (layers, message) => ({ group: layers.flatMap((layer) => [`@/${layer}`, `@/${layer}/**`]), message });
const LIB_DEPS = forbid(["server", "shared", "sites", "i18n", "app"], "lib/ là khung kỹ thuật: không phụ thuộc server/shared/sites.");
const SERVER_DEPS = forbid(["shared", "sites", "i18n", "app"], "server/ chỉ được dùng lib/.");
const SHARED_DEPS = forbid(["sites", "i18n", "app"], "shared/ không phụ thuộc site. Code dùng ≥ 2 site mới đưa ra shared.");

/** `no-restricted-imports` không gộp giữa các block (block sau thay block trước) → mỗi block khai báo đủ. */
const restrictImports = ({ axios = true, patterns = [] } = {}) => [
    "error",
    { paths: axios ? [AXIOS] : [], patterns },
];

const eslintConfig = defineConfig([
    ...nextVitals,
    ...nextTs,
    // Format (cả team): thụt lề 4 dấu cách, không tab, không khoảng trắng cuối dòng, có dòng trống cuối file.
    // Sửa tự động: `npm run lint:fix`. Cấu hình editor tương ứng: .editorconfig, .vscode/settings.json.
    {
        files: ["**/*.{ts,tsx,mts,cts,js,jsx,mjs,cjs}"],
        plugins: { "@stylistic": stylistic },
        rules: {
            "@stylistic/indent": ["error", 4, { SwitchCase: 1 }],
            "@stylistic/indent-binary-ops": ["error", 4],
            "@stylistic/jsx-indent-props": ["error", 4],
            "@stylistic/no-tabs": "error",
            "@stylistic/no-mixed-spaces-and-tabs": "error",
            "@stylistic/no-trailing-spaces": "error",
            "@stylistic/eol-last": "error",
        },
    },
    {
        files: ["**/*.tsx"],
        rules: {
            // i18n: cấm chữ hardcode trong JSX, mọi chuỗi hiển thị phải qua next-intl (t("...")).
            "react/jsx-no-literals": ["error", { noStrings: true, ignoreProps: true, allowedStrings: ["·", "—", "/", ":", "|"] }],
        },
    },
    // Chỉ transport trong lib/http được dùng axios; nơi khác đi qua HttpClient (IoC).
    { rules: { "no-restricted-imports": restrictImports() } },
    { files: ["src/lib/**"], rules: { "no-restricted-imports": restrictImports({ patterns: [LIB_DEPS] }) } },
    { files: ["src/lib/http/**"], rules: { "no-restricted-imports": restrictImports({ axios: false, patterns: [LIB_DEPS] }) } },
    { files: ["src/server/**"], rules: { "no-restricted-imports": restrictImports({ patterns: [SERVER_DEPS] }) } },
    { files: ["src/shared/**"], rules: { "no-restricted-imports": restrictImports({ patterns: [SHARED_DEPS] }) } },
    // Site (package src/sites/<domain> + route src/app/<domain>) không import code của site khác.
    ...SITES.map((site) => ({
        files: [`src/sites/${site}/**`, `src/app/${site}/**`],
        rules: {
            "no-restricted-imports": restrictImports({
                patterns: SITES.filter((other) => other !== site).map((other) => ({
                    group: [`**/${other}`, `**/${other}/**`],
                    message: `Site ${site} không được import site ${other}. Code dùng ≥ 2 site đưa ra src/shared.`,
                })),
            }),
        },
    })),
    {
        files: ["**/*.test.ts", "**/*.test.tsx", "tests/**"],
        rules: { "react/jsx-no-literals": "off" },
    },
    globalIgnores([".next/**", "out/**", "build/**", "next-env.d.ts", "coverage/**"]),
    globalIgnores(["public/quiz/mediapipe/*/wasm/*.js"], "MediaPipe upstream WASM loaders"),
]);

export default eslintConfig;
