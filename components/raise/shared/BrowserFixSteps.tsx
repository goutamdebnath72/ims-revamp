"use client";

// components/raise/shared/BrowserFixSteps.tsx
//
// THE TWO BROWSER REMEDIES that several self-checks ask for, written ONCE as step cards (components/raise/shared/StepCard.tsx):
//   <ProxyExceptionsStep />  set the Exceptions of the Windows proxy to the DSP list (the usual fix when a page of dsp.com does not open), with the list to copy and the visual guide
//   <ClearHistoryStep />     clear the browser history completely (All time), with the visual guide
// Used by the Biometric check (Steps B and C) and the Network / DSP.COM check (a page of dsp.com that does not open).

import * as React from "react";
import { Check, Copy } from "lucide-react";
import { KeyCap } from "@/components/ui";
import { cn } from "dsp-shared/cn";
import { copyText } from "@/lib/clipboard";
import { PROXY_EXCEPTIONS_VALUE } from "@/lib/windows-proxy";
import { PROXY_TRIGGER_CLASS } from "@/components/raise/connectivity/ServiceChecks";
import { StepCard } from "@/components/raise/shared/StepCard";

/** The Exceptions list as a chip: one press copies it. */
export function CopyExceptionsChip() {
  const [copied, setCopied] = React.useState(false);

  const handleCopy = async () => {
    if (await copyText(PROXY_EXCEPTIONS_VALUE)) {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    }
  };

  return (
    <button
      type="button"
      onClick={handleCopy}
      className={cn(
        "press inline-flex cursor-pointer items-center gap-1.5 rounded-xl border px-2.5 py-1 text-[0.75rem] font-bold transition",
        copied ? "border-emerald-500/50 bg-emerald-500/15 text-emerald-800 dark:text-emerald-200" : "border-line bg-field text-ink hover:border-primary-500/45"
      )}
    >
      <code className="font-mono">{PROXY_EXCEPTIONS_VALUE}</code>
      {copied ? <Check className="size-3.5 text-emerald-600 dark:text-emerald-300" /> : <Copy className="size-3.5 text-ink-soft" />}
    </button>
  );
}

interface FixStepProps {
  number: React.ReactNode;
  /** Steps shown and done together share a group (lib/step-flow.ts). */
  group?: string;
  id?: string;
  /** The person has closed this step's guide: the step goes quiet and the next one takes the glow (components/raise/shared/useGuideProgress.ts). */
  done?: boolean;
  /** Opens the visual guide of this step. */
  onOpenGuide: () => void;
}

export function ProxyExceptionsStep({ number, group, id, done, onOpenGuide, tag }: FixStepProps & { /** A small word after the title ("Most Common Fix"). */ tag?: string }) {
  return (
    <StepCard
      id={id}
      number={number}
      group={group}
      done={done}
      title={
        <>
          Check the Windows Proxy Settings, Especially the Exceptions
          {tag && <span className="ml-1.5 inline-flex rounded-full bg-amber-500/20 px-2 py-0.5 align-middle text-[0.625rem] font-extrabold uppercase tracking-wider text-amber-800 dark:text-amber-200">{tag}</span>}
        </>
      }
      aside={
        <button type="button" onClick={onOpenGuide} className={PROXY_TRIGGER_CLASS}>
          Windows Proxy Visual Guide
        </button>
      }
      note={
        <>
          Open the <strong className="text-ink">Exceptions</strong> box in <strong className="text-ink">Windows Proxy</strong> (see guide), <strong className="text-ink">delete</strong> everything currently inside, copy-paste the exact text below, and close all open dialog boxes one by one by clicking{" "}
          <strong className="text-ink">OK</strong>:
        </>
      }
    >
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-[0.75rem] font-bold text-ink">Copy Exceptions:</span>
        <CopyExceptionsChip />
      </div>
    </StepCard>
  );
}

export function ClearHistoryStep({ number, group, id, done, onOpenGuide, finish, children }: FixStepProps & {
  /** The last instruction: what to open after the browser was closed and opened again. */
  finish: React.ReactNode;
  /** Whatever the check adds below the list (the "your answers are saved" assurance). */
  children?: React.ReactNode;
}) {
  return (
    <StepCard
      id={id}
      number={number}
      group={group}
      done={done}
      title="Clear Browser History Completely"
      aside={
        <button type="button" onClick={onOpenGuide} className={PROXY_TRIGGER_CLASS}>
          Clear History Visual Guide
        </button>
      }
    >
      <ol className="list-decimal space-y-1 pl-5 text-[0.75rem] leading-relaxed text-ink/90">
        <li>
          Open Google Chrome and press <KeyCap size="sm">Ctrl</KeyCap> + <KeyCap size="sm">H</KeyCap> to open History.
        </li>
        <li>
          On the left, click <strong>Clear browsing data</strong> / <strong>Delete browsing data</strong>.
        </li>
        <li>
          Select <strong>All time</strong> (if not shown at top on older Chrome, click the <strong>Advanced</strong> tab first and pick <strong>All time</strong> from the dropdown).
        </li>
        <li>
          Keep these boxes ticked: browsing history, cookies, cached files, download history, site settings and hosted app data (see the guide). Leave <strong>Passwords</strong> and <strong>Autofill</strong> unticked, then click <strong>Clear data</strong> / <strong>Delete data</strong>.
        </li>
        <li>
          Wait until finished, <strong>close Google Chrome completely</strong>, reopen it, {finish}
        </li>
      </ol>
      {children}
    </StepCard>
  );
}
