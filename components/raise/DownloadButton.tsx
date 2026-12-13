"use client";

// components/raise/DownloadButton.tsx
//
// A "press to download" button for a file served by one of the app/api/downloads/* routes (lib/downloadFile.ts). Reusable: give it the address and the words.
// While it works it shows a spinner; if the server says the file is not there yet (or anything fails) it shows that sentence under the button instead of failing silently.
// EVERY download button is in the ACCENT colour (components/ui/accent.ts: the calm burnt orange, the same as the number to ring in the ContactCard), so it stands out from the blue buttons around it (the owner, 2026-12-13).

import * as React from "react";
import { Check, Download, Loader2 } from "lucide-react";
import { Button } from "@/components/ui";
import { cn } from "dsp-shared/cn";
import { ACCENT_BUTTON } from "@/components/ui/accent";

export function DownloadButton({
  href,
  label,
  fallbackFilename,
  className,
  large = false,
  shortLabel,
}: {
  href: string;
  label: string;
  fallbackFilename: string;
  className?: string;
  /** A big file (hundreds of MB): it is NOT read into the browser's memory. The server is asked once (so a missing file is told here, in words), then the browser itself downloads it with its own progress bar. */
  large?: boolean;
  /** A shorter text to SHOW when the card around the button already names the file; the full label is still read out by screen readers. */
  shortLabel?: string;
}) {
  const [busy, setBusy] = React.useState(false);
  const [done, setDone] = React.useState(false);
  const [error, setError] = React.useState("");

  const download = async () => {
    setBusy(true);
    setError("");
    try {
      const ask = new AbortController();
      const res = await fetch(href, { credentials: "same-origin", signal: ask.signal });
      if (large && res.ok) {
        ask.abort(); // only the answer's first line was wanted: the browser downloads the file by itself now
        const link = document.createElement("a");
        link.href = href;
        link.download = fallbackFilename;
        document.body.appendChild(link);
        link.click();
        link.remove();
        setDone(true);
        return;
      }
      if (!res.ok) {
        const body = (await res.json().catch(() => null)) as { error?: string } | null;
        setError(body?.error ?? "This file is not available right now. Please try again later.");
        return;
      }
      const blob = await res.blob();
      const name = (res.headers.get("content-disposition") ?? "").match(/filename="?([^"]+)"?/i)?.[1] || fallbackFilename;
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = name;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
      setDone(true);
    } catch {
      setError("The download could not start. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className={className}>
      <Button type="button" size="sm" onClick={download} disabled={busy} className={cn("gap-1.5", ACCENT_BUTTON)}>
        {busy ? <Loader2 className="size-3.5 animate-spin" /> : done ? <Check className="size-3.5" /> : <Download className="size-3.5" />}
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
