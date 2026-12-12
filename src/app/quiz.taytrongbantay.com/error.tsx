"use client";

import { useEffect } from "react";

import { ErrorState } from "@/sites/quiz.taytrongbantay.com/components/error-state";

/** Lỗi không lường trước trong trang của site quiz (trong layout site, ngoài header của nhóm `(main)`). */
export default function QuizError({ error, retry }: { error: unknown; retry: () => void }) {
    useEffect(() => {
        console.error(error);
    }, [error]);

    return (
        <main className="mx-auto flex min-h-screen w-full max-w-xl items-center px-4 py-12">
            <div className="w-full">
                <ErrorState onRetry={retry} />
            </div>
        </main>
    );
}
