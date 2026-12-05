"use client";

// components/raise/DownloadButton.tsx
//
// A "press to download" button for a file served by one of the app/api/downloads/* routes (lib/downloadFile.ts). Reusable: give it the address and the words.
// While it works it shows a spinner; if the server says the file is not there yet (or anything fails) it shows that sentence under the button instead of failing silently.

import * as React from "react";
import { Check, Download, Loader2 } from "lucide-react";
import { Button } from "@/components/ui";

export function DownloadButton({
  href,
  label,
  fallbackFilename,
  className,
}: {
  href: string;
  label: string;
  fallbackFilename: string;
  className?: string;
}) {
  const [busy, setBusy] = React.useState(false);
  const [done, setDone] = React.useState(false);
  const [error, setError] = React.useState("");

  const download = async () => {
    setBusy(true);
    setError("");
    try {
      const res = await fetch(href, { credentials: "same-origin" });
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
      <Button type="button" size="sm" variant="primary" onClick={download} disabled={busy} className="gap-1.5">
        {busy ? <Loader2 className="size-3.5 animate-spin" /> : done ? <Check className="size-3.5" /> : <Download className="size-3.5" />}
        {label}
      </Button>
      {error && (
        <p role="alert" className="mt-1.5 text-[0.75rem] font-semibold text-rose-700 dark:text-rose-300">
          {error}
        </p>
      )}
    </div>
  );
}
