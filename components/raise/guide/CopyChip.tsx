"use client";

// components/raise/guide/CopyChip.tsx
//
// A small "label: value" chip that copies the value to the clipboard when clicked (used for commands, addresses and settings people must type exactly).

import * as React from "react";
import { Check, Copy } from "lucide-react";
import { cn } from "dsp-shared/cn";
import { copyText } from "@/lib/clipboard";

export function CopyChip({ label, value }: { label: string; value: string }) {
  const [copied, setCopied] = React.useState(false);

  const handleCopy = async () => {
    if (await copyText(value)) {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    }
  };

  return (
    <button
      type="button"
      onClick={handleCopy}
      title={`Copy ${value}`}
      className={cn(
        "press inline-flex cursor-pointer items-center gap-2 rounded-xl border px-3 py-1.5 text-left transition",
        copied
          ? "border-emerald-500/50 bg-emerald-500/12 text-emerald-800 dark:border-emerald-400/50 dark:bg-emerald-500/15 dark:text-emerald-200"
          : "border-line bg-field text-ink hover:border-primary-500/45"
      )}
    >
      <span className="text-[0.6875rem] font-semibold text-ink-soft">{label}:</span>
      <code className="font-mono text-[0.75rem] font-bold text-ink">{value}</code>
      {copied ? (
        <Check className="size-3.5 shrink-0 text-emerald-600 dark:text-emerald-300" />
      ) : (
        <Copy className="size-3.5 shrink-0 text-ink-soft" />
      )}
    </button>
  );
}
