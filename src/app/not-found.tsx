import type { Metadata } from "next";
import { headers } from "next/headers";
import { getTranslations } from "next-intl/server";
import { Suspense } from "react";

import { GenericNotFound } from "@/shared/components/generic-not-found";
import { isSiteKey, SITE_HEADER } from "@/sites/registry";
import { SITE_NOT_FOUND } from "@/sites/not-found";

export async function generateMetadata(): Promise<Metadata> {
    const t = await getTranslations("common.notFound");
    return { title: { absolute: t("metaTitle") } };
}

/**
 * 404 dùng chung mọi site (URL không khớp route và mọi lời gọi notFound()). Next chỉ dùng not-found.tsx gốc cho URL
 * không khớp, nên giao diện theo site được chọn ở đây từ header `SITE_HEADER` mà proxy.ts gắn vào request.
 */
export default function NotFound() {
    return (
        <Suspense>
            <SiteNotFound />
        </Suspense>
    );
}

async function SiteNotFound() {
    const site = (await headers()).get(SITE_HEADER);
    const SitePage = isSiteKey(site) ? SITE_NOT_FOUND[site] : undefined;
    return SitePage ? <SitePage /> : <GenericNotFound />;
}
