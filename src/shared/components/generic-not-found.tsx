import Link from "next/link";
import { getTranslations } from "next-intl/server";

/** Trang 404 mặc định cho site không khai báo giao diện 404 riêng (`sites/site-not-found.tsx`). */
export async function GenericNotFound() {
    const t = await getTranslations("common.notFound");

    return (
        <main className="mx-auto flex min-h-screen max-w-xl flex-col items-center justify-center gap-4 p-6 text-center">
            <h1 className="text-2xl font-semibold">{t("title")}</h1>
            <p className="text-gray-500">{t("description")}</p>
            <Link href="/" className="text-blue-600 hover:underline">
                {t("backHome")}
            </Link>
        </main>
    );
}
