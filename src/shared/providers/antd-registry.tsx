"use client";

import { createCache, extractStyle, StyleProvider, type StyleProviderProps } from "@ant-design/cssinjs";
import CacheEntity from "@ant-design/cssinjs/es/Cache";
import { useServerInsertedHTML } from "next/navigation";
import { useId, useState } from "react";

/**
 * Thay cho `AntdRegistry` của `@ant-design/nextjs-registry`.
 *
 * `AntdRegistry` gọi `createCache()` → `Math.random()` trong lúc render; khi bật `cacheComponents`,
 * Next.js chặn giá trị không ổn định trong lúc prerender (lỗi "blocking-prerender-random-client").
 * Ở server ta tạo cache với id ổn định từ `useId()`; ở trình duyệt vẫn dùng `createCache()` gốc
 * (cần để gom các thẻ <style> SSR lên <head>). Id này không xuất hiện trong HTML nên không lệch hydrate.
 */
export function AntdRegistry({ children, ...props }: Omit<StyleProviderProps, "cache">) {
    const id = useId();
    const [cache] = useState(() => (typeof window === "undefined" ? new CacheEntity(`ssr${id}`) : createCache()));

    useServerInsertedHTML(() => {
        const styleText = extractStyle(cache, { plain: true, once: true });
        if (styleText.includes('.data-ant-cssinjs-cache-path{content:"";}')) return null;
        return (
            <style
                id="antd-cssinjs"
                data-rc-order="prepend"
                data-rc-priority="-1000"
                dangerouslySetInnerHTML={{ __html: styleText }}
            />
        );
    });

    return (
        <StyleProvider {...props} cache={cache}>
            {children}
        </StyleProvider>
    );
}
