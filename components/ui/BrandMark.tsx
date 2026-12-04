// components/ui/BrandMark.tsx
// IMS emblem matching ESS's gradient sky-blue tile and typography.

import { ShieldCheck } from "lucide-react";

export default function BrandMark({
  compact = false,
  title = "IMS",
  subtitle = "Durgapur Steel Plant",
}: {
  compact?: boolean;
  title?: string;
  subtitle?: string;
}) {
  return (
    <div className="flex items-center gap-3">
      <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-gradient-to-br from-primary-400 via-primary-600 to-primary-800 text-white shadow-[0_0.6rem_1.8rem_-0.5rem_rgb(2_132_199/0.7)] ring-1 ring-white/30">
        <ShieldCheck className="size-6" strokeWidth={2.2} />
      </span>
      {!compact && (
        <span className="leading-tight">
          <span className="block font-heading text-2xl font-bold tracking-tight text-ink">
            {title}
          </span>
          <span className="block text-sm font-medium text-ink-soft">
            {subtitle}
          </span>
        </span>
      )}
    </div>
  );
}
