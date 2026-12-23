"use client";

import { useState } from "react";

export type AccountAvatarSize = "sm" | "md" | "lg";

const SIZE_CLASS: Record<AccountAvatarSize, string> = {
    sm: "size-8 text-sm",
    md: "size-11 text-base",
    lg: "size-28 text-4xl",
};

/**
 * Chữ cái đầu cho ảnh mặc định: tên một chữ → 1 ký tự; nhiều chữ → chữ đầu của họ + chữ đầu của tên
 * ("Nguyễn Văn An" → "NA"). Tên rỗng → chuỗi rỗng.
 */
export function avatarInitials(fullName: string): string {
    const words = fullName.normalize("NFC").trim().split(/\s+/).filter(Boolean);
    if (words.length === 0) return "";
    const first = Array.from(words[0])[0];
    const last = words.length > 1 ? Array.from(words[words.length - 1])[0] : "";
    return `${first}${last}`.toLocaleUpperCase("vi");
}

/**
 * Ảnh đại diện tròn (viền `ink`): có `url` → ảnh (backend đã cắt vuông, `object-cover` cho ảnh xem trước chưa cắt);
 * không có hoặc tải ảnh lỗi → chữ cái đầu của tên trên nền `accent`.
 * `alt` bỏ trống khi tên đã hiện cạnh ảnh (ảnh chỉ trang trí).
 */
export function AccountAvatar({
    name,
    url,
    size = "md",
    alt = "",
    className = "",
}: {
    name: string;
    url: string | null;
    size?: AccountAvatarSize;
    alt?: string;
    className?: string;
}) {
    // URL đã tải lỗi (link hết hạn, media disk lỗi…) → hiện chữ cái đầu; đổi URL thì thử lại. State UI cục bộ.
    const [failedUrl, setFailedUrl] = useState<string | null>(null);
    const showImage = url !== null && url !== failedUrl;

    return (
        <span
            className={`inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full border-2 border-ink bg-accent font-display font-extrabold text-ink ${SIZE_CLASS[size]} ${className}`}
            role={alt && !showImage ? "img" : undefined}
            aria-label={alt && !showImage ? alt : undefined}
            aria-hidden={alt ? undefined : true}
        >
            {showImage ? (
                // Ảnh ở media disk (S3 / R2 / MinIO, domain theo env) và đã thu về 256×256 → không qua next/image.
                // eslint-disable-next-line @next/next/no-img-element
                <img src={url} alt={alt} className="size-full object-cover" onError={() => setFailedUrl(url)} />
            ) : (
                avatarInitials(name)
            )}
        </span>
    );
}
