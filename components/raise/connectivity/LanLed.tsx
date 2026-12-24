// components/raise/connectivity/LanLed.tsx
//
// ONE SMALL ROUND LIGHT OF THE LAN PORT, drawn once for every place that shows one (the admin's knowledge window, the picture of the port, the four answer boxes of step 5): dark when off, glowing when steady, glowing and flashing when blinking.
// The upper light is amber (the activity light), the lower light green (the link light): the usual pair (the legend says that a few PCs differ). The flash is the global `nic-amber-led`, which stops under reduced motion.
import { cn } from "dsp-shared/cn";
import type { LedState } from "@/lib/lan-lights-knowledge";

const SIZE = { xs: "size-1.5", sm: "size-3", md: "size-3.5", lg: "size-5" } as const;
const GLOW = {
  xs: { amber: "shadow-[0_0_0.375rem_#f59e0b]", green: "shadow-[0_0_0.375rem_#22c55e]" },
  sm: { amber: "shadow-[0_0_0.5rem_0.0625rem_rgba(245,158,11,0.8)]", green: "shadow-[0_0_0.5rem_0.0625rem_rgba(34,197,94,0.8)]" },
  md: { amber: "shadow-[0_0_0.875rem_0.25rem_rgba(245,158,11,0.8)]", green: "shadow-[0_0_0.875rem_0.25rem_rgba(34,197,94,0.8)]" },
  lg: { amber: "shadow-[0_0_0.875rem_0.25rem_rgba(245,158,11,0.8)]", green: "shadow-[0_0_0.875rem_0.25rem_rgba(34,197,94,0.8)]" },
} as const;

export function LanLed({ state, colour, size = "md", className }: { state: LedState; colour: "amber" | "green"; size?: keyof typeof SIZE; className?: string }) {
  const on = state !== "off";
  return (
    <span
      aria-hidden
      className={cn(
        "inline-block shrink-0 rounded-full border border-black/40 transition",
        SIZE[size],
        !on && "bg-slate-900/90",
        on && colour === "amber" && cn("bg-amber-400", GLOW[size].amber),
        on && colour === "green" && cn("bg-emerald-400", GLOW[size].green),
        state === "blink" && "nic-amber-led",
        className
      )}
    />
  );
}
