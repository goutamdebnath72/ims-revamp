"use client";

// components/incident/dialogs/AdminResetDialog.tsx
// THE SHELL OF A PASSWORD RESET THAT AN ADMIN CONFIRMS WITH THEIR OWN PASSWORD: the explanation, the facts about the person (given), the admin's password with an eye button, the error, and the button that posts. The button turns on only when the typed password is the admin's own: a moment after typing stops the server is asked (/api/admin/check-password), and a changed password must be checked again. The ESS and SAP dialogs only say what to post and what to show. A dialog cannot be closed while the request is on its way. Starts afresh each time it opens.
import * as React from "react";
import { useSingleFlight } from "@/hooks/useSingleFlight";
import { Alert, Button, DialogRoot, DialogContent, DialogDescription, DialogHeader, DialogTitle, PasswordInput } from "@/components/ui";

/** How long typing must pause before the password is checked. */
const CHECK_DELAY_MS = 600;

export function AdminResetDialog({ open, onClose, onSuccess, title, description, endpoint, body, canSubmit, submitLabel, passwordFirst, children }: {
  open: boolean; onClose: () => void; onSuccess: () => void; title: string; description: string; endpoint: string;
  /** What to post, besides the admin's password. */
  body: () => Record<string, unknown>;
  /** Whether the rest of the form is complete (the password is checked here). */
  canSubmit: boolean; submitLabel: string;
  /** The password box gets the cursor first (when everything above it is already filled in). */
  passwordFirst?: boolean;
  children?: React.ReactNode;
}) {
  const [password, setPassword] = React.useState("");
  // the one-press rule: a second press or Enter while the reset is on its way does nothing, decided on the spot (hooks/useSingleFlight.ts)
  const { busy, run } = useSingleFlight();
  const [error, setError] = React.useState("");
  // the password the server has answered for, and what it said ("checking" while the answer is on its way)
  const [check, setCheck] = React.useState<{ for: string; state: "checking" | "yes" | "no" | "locked" } | null>(null);
  const verified = check?.for === password && check.state === "yes";

  // a moment after typing stops, ask the server whether this is the admin's own password; an answer for an older text is dropped
  React.useEffect(() => {
    if (!open || !password) { setCheck(null); return; }
    let current = true;
    const timer = window.setTimeout(async () => {
      setCheck({ for: password, state: "checking" });
      try {
        const response = await fetch("/api/admin/check-password", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ adminPassword: password }) });
        const result = (await response.json().catch(() => ({}))) as { ok?: boolean };
        if (current) setCheck({ for: password, state: response.status === 429 ? "locked" : result.ok === true ? "yes" : "no" });
      } catch {
        if (current) setCheck({ for: password, state: "no" });
      }
    }, CHECK_DELAY_MS);
    return () => { current = false; window.clearTimeout(timer); };
  }, [password, open]);
  const note = check?.for !== password ? null : check.state;

  // a dialog that is opened again starts with an empty password and no old error
  React.useEffect(() => { if (!open) { setPassword(""); setError(""); } }, [open]);

  const submit = () => run(async () => {
    setError("");
    try {
      const response = await fetch(endpoint, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ adminPassword: password, ...body() }) });
      const result = (await response.json()) as { error?: string };
      if (!response.ok) throw new Error(result.error || "An unknown error occurred.");
      onSuccess();
    } catch (err) {
      setError(err instanceof Error ? err.message : "An unknown error occurred.");
    }
  });

  return (
    <DialogRoot open={open} onOpenChange={(o) => { if (!o && !busy) onClose(); }}>
      <DialogContent className="w-[min(30rem,calc(100vw-2rem))]">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>
        <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); if (canSubmit && verified && !busy) void submit(); }}>
          {error && <Alert tone="error">{error}</Alert>}
          {children}
          <PasswordInput label="Enter your password to confirm" required value={password} onChange={(e) => setPassword(e.target.value)} disabled={busy} autoFocus={passwordFirst}
            error={note === "no" ? "This is not your password." : note === "locked" ? "Too many wrong tries. Please wait a few minutes." : undefined}
            helperText={note === "checking" ? "Checking…" : note === "yes" ? "Password matched." : undefined} />
          <div className="flex flex-wrap justify-end gap-2.5 pt-1">
            <Button variant="ghost" onClick={onClose} disabled={busy}>Cancel</Button>
            <Button type="submit" variant="danger" loading={busy} disabled={!verified || !canSubmit}>{submitLabel}</Button>
          </div>
        </form>
      </DialogContent>
    </DialogRoot>
  );
}

/** A small table of facts about the person whose password is reset. */
export function PersonFacts({ rows }: { rows: Array<[string, React.ReactNode]> }) {
  return (
    <dl className="tile divide-y divide-line rounded-2xl text-sm">
      {rows.map(([k, v]) => (
        <div key={k} className="grid grid-cols-[minmax(6rem,38%)_minmax(0,1fr)] gap-x-3 px-3.5 py-2">
          <dt className="font-semibold text-ink-soft">{k}</dt>
          <dd className="min-w-0 break-words font-medium text-ink">{v}</dd>
        </div>
      ))}
    </dl>
  );
}
