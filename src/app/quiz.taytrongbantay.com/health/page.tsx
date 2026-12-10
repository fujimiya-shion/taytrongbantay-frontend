import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { Suspense } from "react";

import { HealthStatusSection } from "@/sites/quiz.taytrongbantay.com/features/health/components/health-status-section";
import { HealthStatusSkeleton } from "@/sites/quiz.taytrongbantay.com/features/health/components/health-status-skeleton";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("quiz.health");
  return { title: t("meta.title") };
}

/** Page mỏng: chỉ ghép component của feature. */
export default function HealthPage() {
  return (
    <Suspense fallback={<HealthStatusSkeleton />}>
      <HealthStatusSection />
    </Suspense>
  );
}
