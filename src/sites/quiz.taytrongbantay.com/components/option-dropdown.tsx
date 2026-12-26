"use client";

import { Select } from "antd";

interface DropdownOption<Value extends string> {
    value: Value;
    label: string;
    description?: string;
}

interface OptionDropdownProps<Value extends string> {
    label: string;
    disabled?: boolean;
    value: Value;
    options: DropdownOption<Value>[];
    onChange(value: Value): void;
}

export function OptionDropdown<Value extends string>({ label, disabled, value, options, onChange }: OptionDropdownProps<Value>) {
    return (
        <Select<Value, DropdownOption<Value>> aria-label={label} disabled={disabled}
            size="large" value={value} options={options} onChange={onChange} virtual={false}
            classNames={{
                root: "w-full min-h-14 rounded-full! border-2! border-ink! bg-surface! text-left shadow-hard-sm",
                content: "font-display text-xl! font-extrabold! text-ink! sm:text-2xl!",
                suffix: "text-ink!",
                popup: {
                    root: "rounded-card! border-2 border-ink bg-surface! p-2! shadow-hard!",
                    listItem: "my-0.5 min-h-12 rounded-card! px-3! py-2!",
                },
            }}
            optionRender={({ data }) => (
                <span className="flex flex-col gap-0.5 whitespace-normal">
                    <span className="font-display text-lg font-extrabold text-ink">{data.label}</span>
                    {data.description && <span className="text-sm leading-snug text-muted">{data.description}</span>}
                </span>
            )}
        />
    );
}
