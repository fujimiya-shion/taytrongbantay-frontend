"use client";

import { useEffect } from "react";

import { ErrorState } from "@/sites/quiz.taytrongbantay.com/components/error-state";
import { PageContainer } from "@/sites/quiz.taytrongbantay.com/components/page-container";

/** Lỗi trong trang của layout chính — giữ header / footer. */
export default function MainError({ error, retry }: { error: unknown; retry: () => void }) {
    useEffect(() => {
        console.error(error);
    }, [error]);

    return (
        <PageContainer>
            <ErrorState onRetry={retry} />
        </PageContainer>
    );
}
