"use client";

// app/tick-preview/TickPreview.tsx
// The real sign-in card (the same dsp-shared card the sign-in page uses) turned over to its green side on its own, with nothing typed and no sign-in, plus the same tick drawn large.
// "Turn over again" puts the card back to its front and turns it again, so the drawing can be watched as often as wanted. Nothing here talks to the server.
import * as React from "react";
import { NeuLoginCard, NeuTick, type NeuLoginStatus } from "dsp-shared/login";
import Aurora from "@/components/ui/Aurora";

export default function TickPreview() {
  const [status, setStatus] = React.useState<NeuLoginStatus>("idle");

  // turn over once, a moment after the page opens
  React.useEffect(() => {
    const t = window.setTimeout(() => setStatus("success"), 600);
    return () => window.clearTimeout(t);
  }, []);

  function again() {
    setStatus("idle");
    window.setTimeout(() => setStatus("success"), 900);
  }

  return (
    <div className="relative flex min-h-dvh flex-col items-center justify-center gap-10 py-10">
      <Aurora />
      <div className="relative z-10 flex w-full flex-col items-center justify-center gap-12 lg:flex-row lg:gap-24">
        <NeuLoginCard
          subtitle="IMS · Durgapur Steel Plant"
          userId=""
          onUserIdChange={() => {}}
          userIdPlaceholder="User ID / Ticket No."
          userIdLabel="User ID or Ticket No."
          password=""
          onPasswordChange={() => {}}
          status={status}
          error={null}
          shakeKey={0}
          onSubmit={() => {}}
          success={{ title: "Welcome Back!", subtitle: "Sign-in Successful", note: "Opening dashboard..." }}
        />
        <div className="flex flex-col items-center gap-6">
          <NeuTick drawn className="size-72" />
          <button
            type="button"
            onClick={again}
            className="rounded-full border border-primary-500/40 bg-primary-500/10 px-6 py-2.5 text-sm font-semibold text-ink hover:bg-primary-500/20"
          >
            Turn over again
          </button>
        </div>
      </div>
    </div>
  );
}
