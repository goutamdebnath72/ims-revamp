import * as React from "react";
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  Info,
} from "lucide-react";
import { cn } from "dsp-shared/cn";

export type AlertTone = "info" | "success" | "warning" | "error";

const alertStyles: Record<AlertTone, string> = {
  info: "border-sky-500/25 bg-sky-500/10 text-sky-900 dark:text-sky-200",
  success:
    "border-emerald-500/30 bg-emerald-500/12 text-emerald-900 dark:text-emerald-200",
  warning:
    "border-amber-500/30 bg-amber-500/12 text-amber-900 dark:text-amber-200",
  error: "border-red-500/30 bg-red-500/10 text-red-700 dark:text-red-300",
};

const alertIcons: Record<AlertTone, React.ReactNode> = {
  info: <Info className="mt-0.5 size-5 shrink-0" />,
  success: <CheckCircle2 className="mt-0.5 size-5 shrink-0" />,
  warning: <AlertTriangle className="mt-0.5 size-5 shrink-0" />,
  error: <AlertCircle className="mt-0.5 size-5 shrink-0" />,
};

export function Alert({
  tone = "info",
  title,
  children,
  className,
}: {
  tone?: AlertTone;
  title?: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      role="alert"
      className={cn(
        "flex items-start gap-3 rounded-2xl border p-4 text-sm leading-relaxed",
        alertStyles[tone],
        className
      )}
    >
      {alertIcons[tone]}
      <div className="min-w-0 flex-1">
        {title && <p className="mb-0.5 font-semibold">{title}</p>}
        <div>{children}</div>
      </div>
    </div>
  );
}
