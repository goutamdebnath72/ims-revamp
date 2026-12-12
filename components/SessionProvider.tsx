"use client";

import * as React from "react";
import type { Session } from "next-auth";
import { SessionProvider } from "next-auth/react";

export default function AuthSessionProvider({
  children,
  session,
}: {
  children: React.ReactNode;
  session?: Session | null;
}) {
  // The session is read again every 30 seconds (and when the window is focused): the role in it is the live one (lib/live-role.ts), so a right withdrawn by the HOD shows on an open page within seconds (components/RoleWatch.tsx).
  return <SessionProvider session={session} refetchInterval={30}>{children}</SessionProvider>;
}
