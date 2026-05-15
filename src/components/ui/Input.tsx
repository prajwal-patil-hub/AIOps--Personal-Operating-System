import { forwardRef, type InputHTMLAttributes } from "react";
import { cn } from "@/lib/utils";

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  error?: string;
  label?: string;
}

const Input = forwardRef<HTMLInputElement, InputProps>(
  ({ className, error, label, id, ...props }, ref) => {
    return (
      <div className="form-group">
        {label ? (
          <label className="form-label" htmlFor={id}>
            {label}
          </label>
        ) : null}
        <input
          ref={ref}
          id={id}
          className={cn("input", error && "input-error", className)}
          {...props}
        />
        {error ? <span className="form-error">{error}</span> : null}
      </div>
    );
  },
);

Input.displayName = "Input";

export { Input };
