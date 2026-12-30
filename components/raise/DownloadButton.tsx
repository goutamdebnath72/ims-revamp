"use client";

// components/raise/DownloadButton.tsx
//
// A "press to download" button for a file served by one of the app/api/downloads/* routes (lib/downloadFile.ts). Reusable: give it the address and the words.
// The server is asked first with "?check=1" (is the file there? this answer is tiny), so a missing file, or a file store that does not answer, is told here in words under the button. Then the browser itself goes to the address and downloads the file with its own progress bar:
// the file is never read into the page's memory, whatever its size, and it does not matter whether the server sends the file itself (the development PC) or sends the browser on to a temporary address of the file store (Vercel).
// While it works it shows a spinner. EVERY download button is in the ACCENT colour (components/ui/accent.ts: the calm burnt orange, the same as the number to ring in the ContactCard), so it stands out from the blue buttons around it (the owner, 2026-12-13).

import * as React from "react";
import { Check, Download } from "lucide-react";
import { Button } from "@/components/ui";
import { cn } from "dsp-shared/cn";
import { ACCENT_BUTTON } from "@/components/ui/accent";
import { Spinner } from "dsp-shared/Spinner";

export function DownloadButton({
  href,
  label,
  fallbackFilename,
  className,
  shortLabel,
  onDownloaded,
}: {
  href: string;
  label: string;
  fallbackFilename: string;
  className?: string;
  /** A shorter text to SHOW when the card around the button already names the file; the full label is still read out by screen readers. */
  shortLabel?: string;
  /** Called once the download has started (a check that logs "downloaded: Yes" needs to know). */
  onDownloaded?: () => void;
}) {
  const [busy, setBusy] = React.useState(false);
  const [done, setDone] = React.useState(false);
  const [error, setError] = React.useState("");

  const download = async () => {
    setBusy(true);
    setError("");
    try {
      const res = await fetch(`${href}${href.includes("?") ? "&" : "?"}check=1`, { credentials: "same-origin" });
      if (!res.ok) {
        const body = (await res.json().catch(() => null)) as { error?: string } | null;
        setError(body?.error ?? "This file is not available right now. Please try again later.");
        return;
      }
      const link = document.createElement("a");
      link.href = href;
      link.download = fallbackFilename;
      document.body.appendChild(link);
      link.click();
      link.remove();
      setDone(true);
      onDownloaded?.();
    } catch {
      setError("The download could not start. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className={className}>
      <Button type="button" size="sm" onClick={download} disabled={busy} className={cn("gap-1.5", ACCENT_BUTTON)}>
        {busy ? <Spinner className="size-3.5" /> : done ? <Check className="size-3.5" /> : <Download className="size-3.5" />}
        {shortLabel ? (
          <>
            <span aria-hidden>{shortLabel}</span>
            <span className="sr-only">{label}</span>
          </>
        ) : (
          label
        )}
      </Button>
      {error && (
        <p role="alert" className="mt-1.5 text-[0.75rem] font-semibold text-rose-700 dark:text-rose-300">
          {error}
        </p>
      )}
    </div>
  );
}
