// components/ui/Aurora.tsx
// Living ESS-style blurred gradient mesh & subtle masked grid in fixed background.
// Uses z-0 (above body background even while MUI CssBaseline coexists); page sections sit at z-10.
//
// Two looks, one component (the glow colours come from the theme tokens, so both follow light/dark):
//  - "page" (default): the login page. Three soft blobs near the corners and centre. LOCKED look: do not change.
//  - "app": the signed-in shell (dashboard and every page with the sidebar). The sidebar and the cards cover much of the screen, so the blobs sit over the content area, are stronger in dark mode, and a slanted wash (top-right to bottom-left) runs under them so the blue tinge reaches every corner (dark mode only; light mode keeps the quiet look).

import { cn } from "@/lib/cn";

export type AuroraVariant = "page" | "app";

interface Blob {
  /** position, size and blur of the blob (Tailwind classes) */
  box: string;
  /** colour token */
  color: string;
  /** opacity in light mode, then dark mode */
  opacity: string;
  drift: string;
}

const BLOBS: Record<AuroraVariant, Blob[]> = {
  page: [
    { box: "-left-[12vw] -top-[18vh] size-[58vmax] blur-[7rem]", color: "bg-glow-1", opacity: "opacity-40", drift: "animate-drift-a" },
    { box: "-bottom-[22vh] -right-[10vw] size-[52vmax] blur-[7.5rem]", color: "bg-glow-2", opacity: "opacity-35", drift: "animate-drift-b" },
    { box: "left-[38vw] top-[30vh] size-[36vmax] blur-[6.5rem]", color: "bg-glow-3", opacity: "opacity-30", drift: "animate-drift-c" },
  ],
  app: [
    { box: "-right-[6vw] -top-[14vh] size-[54vmax] blur-[7rem]", color: "bg-glow-1", opacity: "opacity-40 dark:opacity-75", drift: "animate-drift-a" },
    { box: "-bottom-[20vh] left-[14vw] size-[56vmax] blur-[7.5rem]", color: "bg-glow-2", opacity: "opacity-35 dark:opacity-70", drift: "animate-drift-b" },
    { box: "left-[40vw] top-[34vh] size-[38vmax] blur-[6.5rem]", color: "bg-glow-3", opacity: "opacity-30 dark:opacity-60", drift: "animate-drift-c" },
  ],
};

/** The slanted wash of the "app" look: light from the top right, fading across to the bottom left. */
const APP_WASH =
  "absolute inset-0 hidden bg-gradient-to-bl from-glow-1/45 via-transparent to-glow-2/50 dark:block";

export default function Aurora({ variant = "page" }: { variant?: AuroraVariant }) {
  return (
    <div
      aria-hidden
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden bg-page"
    >
      {variant === "app" && <div className={APP_WASH} />}
      {BLOBS[variant].map((b, i) => (
        <div key={i} className={cn("absolute rounded-full", b.box, b.color, b.opacity, b.drift)} />
      ))}
      <div
        className="absolute inset-0 opacity-[0.5] [mask-image:radial-gradient(ellipse_at_center,black_20%,transparent_72%)]"
        style={{
          backgroundImage:
            "linear-gradient(to right, var(--ess-line) 1px, transparent 1px), linear-gradient(to bottom, var(--ess-line) 1px, transparent 1px)",
          backgroundSize: "3.5rem 3.5rem",
        }}
      />
    </div>
  );
}
