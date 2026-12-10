import type { Metadata } from "next";
import Link from "next/link";
import { getTranslations } from "next-intl/server";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("quiz.home");
  return { title: t("meta.title") };
}

export default async function HomePage() {
  const t = await getTranslations("quiz.home");

  return (
    <section className="flex flex-col gap-3 py-10">
      <h1 className="text-3xl font-semibold">{t("heading")}</h1>
      <p className="text-gray-500">{t("description")}</p>
      <Link href="/health" className="text-blue-600 hover:underline">
        {t("links.health")}
      </Link>
    </section>
  );
}
