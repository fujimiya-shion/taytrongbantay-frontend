import type { SVGProps } from "react";

/**
 * Icon SVG nội bộ (không thêm thư viện icon). Mặc định `aria-hidden` — icon đi kèm chữ; icon đứng một mình
 * thì phần tử bọc ngoài phải có `aria-label`.
 */
type IconProps = SVGProps<SVGSVGElement>;

function Icon({ children, ...props }: IconProps) {
    return (
        <svg
            viewBox="0 0 24 24"
            width="1em"
            height="1em"
            fill="none"
            stroke="currentColor"
            strokeWidth={2}
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden
            focusable={false}
            {...props}
        >
            {children}
        </svg>
    );
}

export const CheckIcon = (props: IconProps) => (
    <Icon {...props}>
        <path d="M5 12.5l4.5 4.5L19 7.5" />
    </Icon>
);

export const CrossIcon = (props: IconProps) => (
    <Icon {...props}>
        <path d="M6 6l12 12M18 6L6 18" />
    </Icon>
);

export const TargetIcon = (props: IconProps) => (
    <Icon {...props}>
        <circle cx="12" cy="12" r="8" />
        <circle cx="12" cy="12" r="3" />
    </Icon>
);

export const MenuIcon = (props: IconProps) => (
    <Icon {...props}>
        <path d="M4 7h16M4 12h16M4 17h16" />
    </Icon>
);

export const UserIcon = (props: IconProps) => (
    <Icon {...props}>
        <circle cx="12" cy="8" r="4" />
        <path d="M4 21c0-4 3.6-7 8-7s8 3 8 7" />
    </Icon>
);

/** Icon tạm của logo: hai nửa trái tim lồng vào nhau (gợi "tay trong tay"). Thay khi có logo thật (DEC-10). */
export const LogoMarkIcon = (props: IconProps) => (
    <Icon strokeWidth={2.2} {...props}>
        <path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6" />
        <path d="M12 20s7-4.4 7-10a4 4 0 0 0-7-2.6" />
        <path d="M9 12h6" />
    </Icon>
);

export const WrenchIcon = (props: IconProps) => (
    <Icon {...props}>
        <path d="M14.7 6.3a4 4 0 0 0 5 5L21 13l-8 8-3-3 8-8-1.3-1.3a4 4 0 0 1-2-2.4zM3 21l4-4" />
    </Icon>
);

export const SoundIcon = ({ muted, ...props }: IconProps & { muted: boolean }) => (
    <Icon {...props}>
        <path d="M11 5 6 9H3v6h3l5 4V5Z" />
        {muted ? <path d="m16 9 5 6m0-6-5 6" /> : <path d="M15 9a4 4 0 0 1 0 6m3-9a8 8 0 0 1 0 12" />}
    </Icon>
);
