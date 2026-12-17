"use client";

// components/incident/action/QuickResetNote.tsx
// WHAT THE ADMIN SEES INSTEAD OF THE FIRST REPLY'S STEPS on a plain SAP or ESS password incident that the person raised for themselves (lib/quick-reset.ts): the call line (facts, as in the steps), one sentence saying that the Reset button below is also the first reply, and a way back to the full steps when the problem is not clear.
import { Button } from "@/components/ui";
import type { QuickResetKind } from "@/lib/quick-reset";

const NAME: Record<QuickResetKind, string> = { sap: "SAP", ess: "ESS" };

export function QuickResetNote({ line, kind, disabled, onAskFirst }: { line: string; kind: QuickResetKind; disabled: boolean; onAskFirst: () => void }) {
  return (
    <div className="space-y-3">
      <div>
        <p className="mb-1.5 text-sm font-semibold text-ink">Your first reply to the caller</p>
        <p className="tile rounded-2xl px-3.5 py-2.5 text-sm font-medium text-ink">{line}</p>
      </div>
      <p className="text-sm text-ink-soft">
        This is a plain {NAME[kind]} password reset, raised by the person for themselves. No steps are needed: pressing <strong className="text-ink">Reset {NAME[kind]} Password</strong> below records your first reply and the reset together.
      </p>
      <Button variant="ghost" size="sm" disabled={disabled} onClick={onAskFirst}>Not clear? Ask the caller first</Button>
    </div>
  );
}
