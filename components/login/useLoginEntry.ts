"use client";

// components/login/useLoginEntry.ts
//
// WHEN THE SIGN-IN CARD MAY BE SHOWN. A visitor with no session sees it at once (also in the server-drawn page). A person who comes back with a saved session (the skip-sign-in pass after a restart, or a stale cookie) must NOT see the card for a moment
// before being taken on or signed out (my rule, 2026-12-21), so the card waits until the tab check has answered.
//
// My rule, 2026-12-23: the card waits for the ANSWER, not for the clean-up after it. The old code waited for the pass check, then the sign-out (a token, then the sign-out, then the session read), then a second session write: five calls one after the other,
// and the header stood alone on the screen meanwhile. Now, the moment the check says "not allowed", the card opens and the sign-out runs behind it. The sign-in button waits for that clean-up (`clearing`) so a new session is never wiped by the old one's sign-out.
// The check runs ONCE per page load, whatever else changes on the page.
import * as React from "react";
import { useRouter } from "next/navigation";
import { signOut, useSession } from "next-auth/react";
import { TAB_AUTH_KEY, clearTabSession, verifyTabSessionDetailed } from "@/lib/tabSession";

/** A slow check never hides the card for longer than this. */
export const LOGIN_ENTRY_LIMIT_MS = 4000;

export type SignedOutWait = React.MutableRefObject<Promise<void>>;

/** `busy`: a sign-in is under way or done (the check must leave it alone). `clearing`: set here to the promise of the background sign-out; the sign-in action awaits it. Returns whether the card may be shown. */
export function useLoginEntry(busy: boolean, clearing: SignedOutWait): boolean {
  const router = useRouter();
  const { status, update } = useSession();
  const [open, setOpen] = React.useState(status === "unauthenticated");
  const checked = React.useRef(false);
  const mounted = React.useRef(false);

  React.useEffect(() => {
    mounted.current = true;
    const limit = window.setTimeout(() => setOpen(true), LOGIN_ENTRY_LIMIT_MS);
    return () => {
      mounted.current = false;
      window.clearTimeout(limit);
    };
  }, []);

  React.useEffect(() => {
    if (status === "unauthenticated") setOpen(true);
  }, [status]);

  React.useEffect(() => {
    if (status !== "authenticated" || busy || checked.current) return;
    if (window.sessionStorage.getItem(TAB_AUTH_KEY) === "1") {
      setOpen(true);
      return;
    }
    checked.current = true;
    // A person who may be taken on to a saved incident: the Raise page and the check of the last visit start downloading while the pass is being checked. The check's code is fetched only now, so a plain visitor's page does not carry it.
    router.prefetch("/raise");
    void import("@/components/raise/lazyChecks").then((m) => m.preloadRememberedCheck()).catch(() => {});

    verifyTabSessionDetailed().then(({ allowed, redirectTo }) => {
      if (!mounted.current) return;
      if (allowed) {
        router.replace(redirectTo ?? "/");
        return;
      }
      clearTabSession();
      setOpen(true);
      clearing.current = signOut({ redirect: false })
        .then(() => update())
        .then(
          () => undefined,
          () => undefined,
        );
    });
  }, [status, busy, router, update, clearing]);

  return open;
}
