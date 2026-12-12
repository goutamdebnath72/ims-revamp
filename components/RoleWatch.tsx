"use client";

// components/RoleWatch.tsx
//
// When the person's role changes while a page is open (the HOD withdrew the admin right, or gave it), the server already honours the new role at once (lib/live-role.ts), but the open page still draws the old menus. This watches the
// session, which the provider re-reads every 30 seconds and when the window is focused again, and when the role differs from the one the page was opened with, it reloads the dashboard, so the screen matches what the server allows.
// Draws nothing.
import * as React from "react";
import { useSession } from "next-auth/react";

export function RoleWatch() {
  const { data: session, status } = useSession();
  const opened = React.useRef<string | null>(null);
  const role = session?.user?.role ?? null;
  React.useEffect(() => {
    if (status !== "authenticated" || !role) return;
    if (opened.current === null) { opened.current = role; return; }
    if (opened.current !== role) window.location.assign("/");
  }, [status, role]);
  return null;
}
