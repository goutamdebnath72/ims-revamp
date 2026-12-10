import * as React from "react";
import { cn } from "dsp-shared/cn";

export interface InputProps
  extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  helperText?: string;
  icon?: React.ReactNode;
  endAdornment?: React.ReactNode;
  wrapperClassName?: string;
}

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  (
    {
      id,
      label,
      error,
      helperText,
      icon,
      endAdornment,
      className,
      wrapperClassName,
      required,
      disabled,
      ...props
    },
    ref
  ) => {
    const generatedId = React.useId();
    const inputId = id ?? generatedId;

    return (
      <div className={cn("w-full", wrapperClassName)}>
        {label && (
          <label
            htmlFor={inputId}
            className="mb-1.5 block text-sm font-semibold text-ink"
          >
            {label}
            {required && <span className="ml-0.5 text-red-500">*</span>}
          </label>
        )}
        <div
          className={cn(
            "field flex items-center gap-3 rounded-2xl px-4",
            error &&
              "border-red-500/60 focus-within:border-red-500 focus-within:shadow-[0_0_0_0.25rem_rgb(239_68_68/0.25)]",
            disabled && "cursor-not-allowed opacity-60"
          )}
        >
          {icon && (
            <span className="shrink-0 text-ink-soft" aria-hidden>
              {icon}
            </span>
          )}
          <input
            ref={ref}
            id={inputId}
            required={required}
            disabled={disabled}
            aria-invalid={Boolean(error)}
            className={cn(
              "w-full bg-transparent py-3 text-base text-ink outline-none placeholder:text-ink-soft/60 disabled:cursor-not-allowed",
              className
            )}
            {...props}
          />
          {endAdornment && (
            <span className="flex shrink-0 items-center">{endAdornment}</span>
          )}
        </div>
        {(error || helperText) && (
          <p
            className={cn(
              "mt-1.5 text-xs",
              error
                ? "font-medium text-red-600 dark:text-red-400"
                : "text-ink-soft"
            )}
          >
            {error || helperText}
          </p>
        )}
      </div>
    );
  }
);
Input.displayName = "Input";
