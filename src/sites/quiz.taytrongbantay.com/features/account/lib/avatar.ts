/**
 * Kiểm tra file ảnh đại diện phía trình duyệt TRƯỚC khi tải lên — khớp luật backend
 * (`UpdateAvatarRequest`: `mimes:jpg,jpeg,png,webp`, `max:2048` KB). Backend vẫn kiểm tra lại (ảnh hỏng, quá nhiều pixel).
 */
export const AVATAR_MAX_BYTES = 2 * 1024 * 1024;

export const AVATAR_MIME_TYPES = ["image/jpeg", "image/png", "image/webp"] as const;

const AVATAR_EXTENSIONS = ["jpg", "jpeg", "png", "webp"];

/** Giá trị `accept` của `<input type="file">`. */
export const AVATAR_ACCEPT = [...AVATAR_MIME_TYPES, ...AVATAR_EXTENSIONS.map((ext) => `.${ext}`)].join(",");

/** Lý do file bị từ chối — key i18n `quiz.profile.avatar.errors.<lý do>`. */
export type AvatarFileProblem = "type" | "size";

export function checkAvatarFile(file: Pick<File, "name" | "size" | "type">): AvatarFileProblem | null {
    // Một số hệ điều hành không điền `type` → dựa vào đuôi file.
    const extension = file.name.split(".").pop()?.toLowerCase() ?? "";
    const typeOk = file.type
        ? (AVATAR_MIME_TYPES as readonly string[]).includes(file.type)
        : AVATAR_EXTENSIONS.includes(extension);
    if (!typeOk) return "type";
    if (file.size > AVATAR_MAX_BYTES) return "size";
    return null;
}
