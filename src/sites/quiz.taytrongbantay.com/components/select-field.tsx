import { Select, type SelectProps } from "antd";
import { useId } from "react";

type SelectFieldProps<Value> = SelectProps<Value> & { label: string };

export function SelectField<Value = string>({ label, id, className = "", ...props }: SelectFieldProps<Value>) {
    const generatedId = useId();
    const fieldId = id ?? generatedId;

    return (
        <div className="grid w-full gap-1 text-left">
            <label htmlFor={fieldId} className="text-sm font-bold">{label}</label>
            <Select<Value> id={fieldId} className={`w-full ${className}`} {...props} />
        </div>
    );
}
