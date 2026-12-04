// components/ui/Aurora.tsx
// Living ESS-style blurred gradient mesh & subtle masked grid in fixed background.
// Uses z-0 (above body background even while MUI CssBaseline coexists); page sections sit at z-10.

export default function Aurora() {
  return (
    <div
      aria-hidden
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden bg-page"
    >
      <div className="absolute -left-[12vw] -top-[18vh] size-[58vmax] animate-drift-a rounded-full bg-glow-1 opacity-40 blur-[7rem]" />
      <div className="absolute -bottom-[22vh] -right-[10vw] size-[52vmax] animate-drift-b rounded-full bg-glow-2 opacity-35 blur-[7.5rem]" />
      <div className="absolute left-[38vw] top-[30vh] size-[36vmax] animate-drift-c rounded-full bg-glow-3 opacity-30 blur-[6.5rem]" />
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
