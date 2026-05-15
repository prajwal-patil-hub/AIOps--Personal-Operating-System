import { forwardRef, type SelectHTMLAttributes } from "react";
import { cn } from "@/lib/utils";

interface SelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
  error?: string;
  label?: string;
  options: Array<{ value: string; label: string }>;
}

const Select = forwardRef<HTMLSelectElement, SelectProps>(
  ({ className, error, label, id, options, ...props }, ref) => {
    return (
      <div className="form-group">
        {label ? (
          <label className="form-label" htmlFor={id}>
            {label}
          </label>
        ) : null}
        <select
          ref={ref}
          id={id}
          className={cn("select", error && "input-error", className)}
          style={{ width: "100%" }}
          {...props}
        >
          {options.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
        {error ? <span className="form-error">{error}</span> : null}
      </div>
    );
  },
);

Select.displayName = "Select";

export { Select };
