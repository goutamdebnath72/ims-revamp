"use client";

import * as React from "react";
import {
  BookOpenCheck,
  ChevronRight,
  FileText,
  Info,
  PhoneCall,
  ShieldAlert,
  ShieldCheck,
} from "lucide-react";
import {
  Badge,
  Button,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogRoot,
  DialogTitle,
} from "@/components/ui";

export default function LoginInfoPanel() {
  const [modalTopic, setModalTopic] = React.useState<"before" | "terms" | null>(
    null
  );

  return (
    <>
      <section className="flex h-full w-full flex-col justify-between gap-8 pt-1">
        <div className="space-y-8">
          <div className="inline-flex items-center gap-2 rounded-full border border-primary-500/25 bg-primary-500/10 px-3.5 py-1.5 text-xs font-semibold uppercase tracking-[0.18em] text-primary-700 dark:text-primary-300">
            <ShieldCheck className="size-3.5" />
            SAIL · Durgapur Steel Plant
          </div>

          <h2 className="font-heading text-4xl font-bold leading-[1.12] tracking-tight text-ink sm:text-5xl">
            IT &amp; Telecom support,{" "}
            <span className="bg-gradient-to-r from-primary-600 via-primary-500 to-cyan-500 bg-clip-text text-transparent dark:from-primary-300 dark:via-sky-300 dark:to-cyan-300">
              streamlined.
            </span>
          </h2>

          <p className="max-w-xl text-base leading-relaxed text-ink-soft sm:text-lg">
            Raise incidents, track live status across shifts, and collaborate
            with CIT, Telecom, ETL, and AMC support teams in one place.
          </p>
        </div>

        <div className="space-y-3">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-ink-soft">
            Need to Know
          </p>

          <div className="grid grid-cols-1 gap-4 sm:auto-rows-fr sm:grid-cols-2 sm:gap-y-6">
            <div className="tile flex h-full items-center gap-3.5 rounded-2xl p-4 sm:px-5">
              <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-primary-500/15 text-primary-700 dark:text-primary-300">
                <Info className="size-4.5" />
              </span>
              <div className="min-w-0">
                <p className="text-sm font-semibold text-ink">
                  ESS Password Login
                </p>
                <p className="mt-0.5 text-xs leading-relaxed text-ink-soft">
                  Use your Employee Self Service (Payslip Viewing) credentials.
                </p>
              </div>
            </div>

            <div className="tile flex h-full items-center justify-between gap-3 rounded-2xl p-4 sm:px-5">
              <div className="flex items-center gap-3.5">
                <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-primary-500/15 text-primary-700 dark:text-primary-300">
                  <PhoneCall className="size-4.5" />
                </span>
                <div>
                  <p className="text-sm font-semibold text-ink">
                    CIT Help Desk
                  </p>
                  <p className="mt-0.5 text-xs text-ink-soft">
                    Login &amp; PAX support
                  </p>
                </div>
              </div>
              <Badge
                tone="primary"
                className="px-3 py-1 font-mono text-sm font-bold tracking-wider"
              >
                42046
              </Badge>
            </div>

            <button
              type="button"
              onClick={() => setModalTopic("before")}
              className="tile press group flex h-full w-full cursor-pointer items-center gap-3.5 rounded-2xl p-4 text-left transition hover:border-primary-500/50 sm:px-5"
            >
              <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-primary-500/15 text-primary-700 dark:text-primary-300">
                <BookOpenCheck className="size-4.5" />
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold text-primary-700 dark:text-primary-300">
                  Read Before Login
                </p>
                <p className="text-xs text-ink-soft">
                  Employee vs. AMC vendor guide
                </p>
              </div>
              <ChevronRight className="size-4 shrink-0 text-ink-soft transition-transform group-hover:translate-x-0.5 group-hover:text-primary-600 dark:group-hover:text-primary-300" />
            </button>

            <button
              type="button"
              onClick={() => setModalTopic("terms")}
              className="tile press group flex h-full w-full cursor-pointer items-center gap-3.5 rounded-2xl p-4 text-left transition hover:border-primary-500/50 sm:px-5"
            >
              <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-primary-500/15 text-primary-700 dark:text-primary-300">
                <FileText className="size-4.5" />
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold text-primary-700 dark:text-primary-300">
                  Terms of Use
                </p>
                <p className="text-xs text-ink-soft">
                  Authorized usage &amp; audit policy
                </p>
              </div>
              <ChevronRight className="size-4 shrink-0 text-ink-soft transition-transform group-hover:translate-x-0.5 group-hover:text-primary-600 dark:group-hover:text-primary-300" />
            </button>
          </div>
        </div>
      </section>

      <DialogRoot
        open={modalTopic !== null}
        onOpenChange={(open) => {
          if (!open) setModalTopic(null);
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2.5">
              <ShieldAlert className="size-6 text-primary-600 dark:text-primary-400" />
              {modalTopic === "before" ? "Read Before Login" : "Terms of Use"}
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
                account credentials provided by CIT.
              </p>
              <p className="text-ink-soft">
                For password resets or login issues, contact Help Desk PAX{" "}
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
    </>
  );
}
