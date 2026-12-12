import { IntlMessageFormat } from "intl-messageformat";
import { describe, expect, it } from "vitest";

import { LOCALES } from "@/lib/i18n/config";

type Tree = { [key: string]: string | Tree };

function flatten(tree: Tree, prefix = ""): Array<[string, string]> {
    return Object.entries(tree).flatMap(([key, value]) =>
        typeof value === "string" ? [[`${prefix}${key}`, value] as [string, string]] : flatten(value, `${prefix}${key}.`),
    );
}

/**
 * next-intl parse message theo cú pháp ICU: `<x>` là thẻ rich-text, `{x}` là biến, `'` là ký tự escape.
 * Message sai cú pháp chỉ bị log lỗi lúc render (trang vẫn 200) → bắt sớm ở đây.
 */
describe.each(LOCALES)("i18n messages (%s)", (locale) => {
    it("mọi message đúng cú pháp ICU", async () => {
        const messages = (await import(`./messages/${locale}.ts`)).default as Tree;
        const invalid = flatten(messages).flatMap(([key, message]) => {
            try {
                new IntlMessageFormat(message, locale);
                return [];
            } catch (error) {
                return [`${key}: ${(error as Error).message}`];
            }
        });
        expect(invalid).toEqual([]);
    });

    it("có đủ key như bộ chuẩn vi", async () => {
        const reference = flatten((await import("./messages/vi")).default as Tree).map(([key]) => key);
        const current = flatten((await import(`./messages/${locale}.ts`)).default as Tree).map(([key]) => key);
        expect(current.sort()).toEqual(reference.sort());
    });
});
