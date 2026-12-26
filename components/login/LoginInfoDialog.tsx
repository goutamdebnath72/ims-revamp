"use client";

// components/login/LoginInfoDialog.tsx
//
// THE TWO POP-UPS OF THE SIGN-IN PAGE ("Read Before Sign-in", "Terms of Use"), moved out of LoginInfoPanel so that their code (the dialog library, about 17 KB) is a separate download and the card is usable before it arrives (my rule, 2026-12-23).
// The panel uses them through components/login/lazyLoginInfoDialog.ts. Locked together with the panel (lib/login.lock.test.ts).
import { ShieldAlert } from "lucide-react";
import { Button } from "dsp-shared/Button";
import {
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogRoot,
  DialogTitle,
} from "dsp-shared/Dialog";
import type { LoginTopic } from "./lazyLoginInfoDialog";

export function LoginInfoDialog({ open: modalTopic, onOpenChange }: { open: LoginTopic | null; onOpenChange: (open: boolean) => void }) {
  return (
    <DialogRoot open={modalTopic !== null} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2.5">
            <ShieldAlert className="size-6 text-primary-600 dark:text-primary-400" />
            {modalTopic === "before" ? "Read Before Sign-in" : "Terms of Use"}
          </DialogTitle>
          <DialogDescription>
            {modalTopic === "before"
              ? "Sign-in instructions for DSP employees and AMC support vendors."
              : "Usage guidelines for the Durgapur Steel Plant Incident Management System."}
          </DialogDescription>
        </DialogHeader>

        {modalTopic === "before" ? (
          <div className="space-y-3 text-sm leading-relaxed text-ink">
            <p>
              <strong>DSP Employees:</strong> Enter your 6-digit intranet
              ticket number and your Employee Self Service (ESS) password.
            </p>
            <p>
              <strong>AMC Support Vendors:</strong> Use your assigned vendor
              account credentials provided by C&amp;IT.
            </p>
            <p className="text-ink-soft">
              For password resets or sign-in issues, contact Help Desk PAX{" "}
              <span className="font-mono font-semibold text-ink">42046</span>.
            </p>
          </div>
        ) : (
          <div className="space-y-3 text-sm leading-relaxed text-ink">
            <p>
              This system is restricted to authorized personnel of SAIL –
              Durgapur Steel Plant for logging and resolving IT and Telecom
              incidents.
            </p>
            <p className="text-ink-soft">
              All actions, status updates, and audit entries are recorded
              against your signed-in account.
            </p>
          </div>
        )}

        <DialogFooter>
          <DialogClose asChild>
            <Button variant="primary" size="sm">
              Got it
            </Button>
          </DialogClose>
        </DialogFooter>
      </DialogContent>
    </DialogRoot>
  );
}
