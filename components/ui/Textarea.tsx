import * as React from "react";
import { cn } from "dsp-shared/cn";

export interface TextareaProps
  extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string;
  error?: string;
  helperText?: string;
  wrapperClassName?: string;
}

export const Textarea = React.forwardRef<HTMLTextAreaElement, TextareaProps>(
  (
    {
      id,
      label,
      error,
      helperText,
      className,
      wrapperClassName,
      required,
      disabled,
      ...props
    },
    ref
  ) => {
    const generatedId = React.useId();
    const textareaId = id ?? generatedId;

    return (
      <div className={cn("w-full", wrapperClassName)}>
        {label && (
          <label
            htmlFor={textareaId}
            className="mb-1.5 block text-sm font-semibold text-ink"
          >
            {label}
            {required && <span className="ml-0.5 text-red-500">*</span>}
          </label>
        )}
        <div
          className={cn(
            "field rounded-2xl px-4 py-3",
            error &&
              "border-red-500/60 focus-within:border-red-500 focus-within:shadow-[0_0_0_0.25rem_rgb(239_68_68/0.25)]",
            disabled && "cursor-not-allowed opacity-60"
          )}
        >
          <textarea
            ref={ref}
            id={textareaId}
            required={required}
            disabled={disabled}
            aria-invalid={Boolean(error)}
            className={cn(
              "w-full resize-y bg-transparent text-base text-ink outline-none placeholder:text-ink-soft/60 disabled:cursor-not-allowed",
              className
            )}
            {...props}
          />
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
Textarea.displayName = "Textarea";
