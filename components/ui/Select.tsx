"use client";

import * as React from "react";
import { Select as RadixSelect } from "radix-ui";
import { Check, ChevronDown } from "lucide-react";
import { cn } from "dsp-shared/cn";

export interface SelectOption {
  value: string;
  label: string;
  disabled?: boolean;
}

export interface SelectProps {
  label?: string;
  value: string;
  onValueChange: (value: string) => void;
  options: SelectOption[];
  placeholder?: string;
  error?: string;
  required?: boolean;
  disabled?: boolean;
  className?: string;
  wrapperClassName?: string;
  /** "pill": a small rounded button for a row of filters; `prefix` is its name inside the button ("Department"), `highlighted` lights it when a value other than the neutral one is chosen. */
  variant?: "field" | "pill";
  prefix?: string;
  highlighted?: boolean;
}

export function Select({
  label,
  value,
  onValueChange,
  options,
  placeholder = "Select an option",
  error,
  required,
  disabled,
  className,
  wrapperClassName,
  variant = "field",
  prefix,
  highlighted,
}: SelectProps) {
  const pill = variant === "pill";
  const triggerId = React.useId();

  return (
    <div className={cn(pill ? "w-auto" : "w-full", wrapperClassName)}>
      {label && !pill && (
        <label
          htmlFor={triggerId}
          className="mb-1.5 block text-sm font-semibold text-ink"
        >
          {label}
          {required && <span className="ml-0.5 text-red-500">*</span>}
        </label>
      )}
      <RadixSelect.Root
        value={value}
        onValueChange={onValueChange}
        disabled={disabled}
      >
        <RadixSelect.Trigger
          id={triggerId}
          aria-invalid={Boolean(error)}
          aria-label={pill ? label ?? prefix : undefined}
          className={cn(
            pill
              ? cn("press flex h-11 w-full cursor-pointer items-center justify-between gap-2.5 rounded-2xl border px-3.5 text-left text-sm font-semibold outline-none transition hover:border-primary-500/50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-500 disabled:cursor-not-allowed disabled:opacity-50",
                  highlighted ? "border-primary-500/55 bg-primary-500/12 text-ink" : "border-line bg-card-solid/50 text-ink-soft")
              : "field flex h-12 w-full cursor-pointer items-center justify-between gap-2 rounded-2xl px-4 text-left text-base text-ink outline-none disabled:cursor-not-allowed disabled:opacity-60 data-[placeholder]:text-ink-soft/70",
            error && "border-red-500/60",
            className
          )}
        >
          <span className="min-w-0 flex-1 truncate">{pill && prefix && <span className="font-medium">{prefix} · </span>}<RadixSelect.Value placeholder={placeholder} /></span>
          <RadixSelect.Icon className="shrink-0 text-ink-soft">
            <ChevronDown className="size-4" />
          </RadixSelect.Icon>
        </RadixSelect.Trigger>
        <RadixSelect.Portal>
          <RadixSelect.Content
            position="popper"
            sideOffset={6}
            className="z-50 max-h-72 min-w-[var(--radix-select-trigger-width)] overflow-hidden rounded-2xl border border-line bg-card-solid p-1.5 text-ink shadow-[0_1.5rem_3rem_-1rem_rgb(0_0_0/0.35)]"
          >
            <RadixSelect.Viewport className="thin-scroll max-h-64 overflow-y-auto">
              {options.map((option) => (
                <RadixSelect.Item
                  key={option.value}
                  value={option.value}
                  disabled={option.disabled}
                  className="relative flex cursor-pointer select-none items-center justify-between rounded-xl px-3 py-2.5 text-sm font-medium text-ink outline-none transition data-[disabled]:pointer-events-none data-[disabled]:opacity-40 data-[highlighted]:bg-primary-500/12 data-[highlighted]:text-primary-800 dark:data-[highlighted]:text-primary-200"
                >
                  <RadixSelect.ItemText>{option.label}</RadixSelect.ItemText>
                  <RadixSelect.ItemIndicator className="ml-2 text-primary-600 dark:text-primary-300">
                    <Check className="size-4" />
                  </RadixSelect.ItemIndicator>
                </RadixSelect.Item>
              ))}
            </RadixSelect.Viewport>
          </RadixSelect.Content>
        </RadixSelect.Portal>
      </RadixSelect.Root>
      {error && (
        <p className="mt-1.5 text-xs font-medium text-red-600 dark:text-red-400">
          {error}
        </p>
      )}
    </div>
  );
}
