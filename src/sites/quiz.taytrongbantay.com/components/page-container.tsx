import type { ReactNode } from "react";

const WIDTHS = { narrow: "max-w-md", default: "max-w-3xl", wide: "max-w-6xl" } as const;

/** Khung nội dung của một trang: căn giữa, padding theo màn hình (điện thoại trước). */
export function PageContainer({ width = "default", children }: { width?: keyof typeof WIDTHS; children: ReactNode }) {
    return <div className={`mx-auto w-full px-4 py-10 sm:px-6 sm:py-14 ${WIDTHS[width]}`}>{children}</div>;
}
