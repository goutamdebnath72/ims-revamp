"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { signOut, useSession } from "next-auth/react";
import { notify } from "@/context/NotificationContext";
import LoginInfoPanel from "@/components/LoginInfoPanel";
import { Aurora, BrandMark, ThemeToggle } from "@/components/ui";
import { NeuLoginCard, neuSuccessHoldMs, type NeuLoginStatus } from "dsp-shared/login";
import { preloadRememberedCheck } from "@/components/raise/lazyChecks";
import { LoginSettleStyle, loginSettleStyle } from "dsp-shared/loginSettle";
import { announceSignIn, signInWithCredentials, warmSignIn } from "dsp-shared/directSignIn";
import {
  TAB_AUTH_KEY,
  clearTabSession,
  markTabSessionAuthorized,
  verifyTabSessionDetailed,
} from "@/lib/tabSession";

export default function LoginPage() {
  const router = useRouter();
  const { status, update: updateSession } = useSession();
  const [userId, setUserId] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [errorMessage, setErrorMessage] = React.useState<string | null>(null);
  const [tiltCount, setTiltCount] = React.useState(0);
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const [isSuccess, setIsSuccess] = React.useState(false);
  const [, startNavigation] = React.useTransition();
  // Resolved by the effect below when SessionProvider has fetched the new session (see announceSignIn).
  const sessionKnown = React.useRef<(() => void) | null>(null);
  React.useEffect(() => {
    if (status === "authenticated") sessionKnown.current?.();
  }, [status]);

  React.useEffect(() => {
    router.prefetch("/");
    warmSignIn(); // the CSRF token is fetched while the person types, so the click sends only the password check
    // The timer behind the green side is deliberately NOT cleared here: the transition that opens the next page waits for it, and a transition that never ends would hold every later navigation.
  }, [router]);

  // Whether the page may show the sign-in card yet. A person who comes back with a saved session (the skip-sign-in pass after a restart, or a stale cookie) must NOT see the card for a moment before being taken on or signed out (my rule, 2026-12-21).
  // "checking" until the session is known and, for a signed-in visitor, until the tab check has answered; "open" when the card may be shown. A time limit keeps a slow check from hiding the card for long.
  const [entry, setEntry] = React.useState<"checking" | "open">(status === "unauthenticated" ? "open" : "checking"); // a visitor with no session sees the card at once, also in the server-rendered page
  React.useEffect(() => {
    const t = window.setTimeout(() => setEntry("open"), 4000);
    return () => window.clearTimeout(t);
  }, []);
  React.useEffect(() => {
    if (status === "unauthenticated") setEntry("open");
  }, [status]);

  // If /login opens with a stale cookie after closing an earlier tab/browser without logout,
  // auto-clear the abandoned session so the app stays cleanly logged out.
  React.useEffect(() => {
    if (status !== "authenticated" || isSubmitting || isSuccess) return;
    if (window.sessionStorage.getItem(TAB_AUTH_KEY) === "1") {
      setEntry("open");
      return;
    }
    // A person who may be taken on to a saved incident: the Raise page and the check of the last visit start downloading while the pass is being checked.
    router.prefetch("/raise");
    preloadRememberedCheck();

    let cancelled = false;
    verifyTabSessionDetailed().then(({ allowed, redirectTo }) => {
      if (cancelled) return;
      if (allowed) {
        router.replace(redirectTo ?? "/");
        return;
      }
      clearTabSession();
      signOut({ redirect: false })
        .then(() => updateSession())
        .catch(() => {})
        .finally(() => setEntry("open"));
    });
    return () => {
      cancelled = true;
    };
  }, [status, isSubmitting, isSuccess, router, updateSession]);

  const triggerTiltError = (msg: string) => {
    setErrorMessage(msg);
    setTiltCount((n) => n + 1);
  };

  const handleLogin = async () => {
    if (isSubmitting || isSuccess) return;

    if (!userId.trim() || !password) {
      triggerTiltError("Please enter your User ID and password.");
      return;
    }

    setIsSubmitting(true);
    setErrorMessage(null);

    try {
      const result = await signInWithCredentials({ ticketNo: userId.trim(), password });

      if (result.error) {
        setPassword("");
        triggerTiltError("Invalid User ID or password.");
        setIsSubmitting(false);
      } else if (result.ok) {
        markTabSessionAuthorized();
        setIsSuccess(true);
        // The green side stays for as long as the card says (the rest of the half turn, the tick drawing itself, a short hold), and the next page is loaded BEHIND it, so it appears the moment that time is up.
        // The navigation to the dashboard starts at once, in parallel with the saved-draft check (a database read that takes about half a second): waiting for the check first put the whole page load (request, code, render) after it and made the dashboard late.
        // React keeps the old page (the card) on screen while a transition is open, and shows the new page when it closes. If the check finds a draft to resume, the navigation is pointed at that step before the transition closes, so the dashboard is never seen.
        // The action also waits for the check, so a slow check holds the card longer rather than flashing the wrong page.
        const shownFor = new Promise<void>((resolve) => window.setTimeout(resolve, neuSuccessHoldMs()));
        const draftCheck = fetch("/api/raise-draft", {
          credentials: "same-origin",
        })
          .then(async (res) => {
            if (!res.ok) return null;
            const body = (await res.json()) as { draft?: { resumable?: boolean } | null };
            return body?.draft?.resumable ? "/raise?resume=1" : null;
          })
          .catch(() => null);
        // The session provider of this page still believes nobody is signed in: tell it to fetch the session, and wait for it (the dashboard's guard would send a person it thinks is signed out back here). A limit keeps a failed fetch from holding the card.
        const sessionFetched = new Promise<void>((resolve) => {
          sessionKnown.current = resolve;
          window.setTimeout(resolve, 3000);
        });
        announceSignIn();
        await sessionFetched;
        startNavigation(async () => {
          router.replace("/");
          const resumePath = await draftCheck;
          if (resumePath) startNavigation(() => router.replace(resumePath));
          await shownFor;
        });
      } else {
        triggerTiltError("Sign-in could not be completed. Please try again.");
        setIsSubmitting(false);
      }
    } catch {
      const msg = "Unexpected server error. Please try again.";
      triggerTiltError(msg);
      notify({ title: "Sign-in failed", message: msg }, "error");
      setIsSubmitting(false);
    }
  };

  const cardStatus: NeuLoginStatus = isSuccess ? "success" : isSubmitting ? "submitting" : "idle";
  const clearError = () => setErrorMessage(null);

  return (
    <div className="relative flex min-h-dvh flex-col">
      <Aurora />
      <LoginSettleStyle />

      <header className="page relative z-10 flex items-center justify-between py-5">
        <BrandMark title="IMS" subtitle="Durgapur Steel Plant" />
        <ThemeToggle />
      </header>

      <main className="page relative z-10 flex flex-1 items-center py-4 lg:py-6">
        {(entry === "open" || isSubmitting || isSuccess) && (
          <div className="flex w-full flex-col items-center justify-between gap-8 lg:flex-row lg:items-center lg:px-4 xl:pl-14 xl:pr-16">
            <div className="order-2 flex w-full min-w-0 flex-1 max-w-[46.5rem] lg:order-1" style={loginSettleStyle()}>
              <LoginInfoPanel />
            </div>

            <NeuLoginCard
              className="order-1 lg:order-2"
              style={loginSettleStyle()}
              subtitle="IMS · Durgapur Steel Plant"
              userId={userId}
              onUserIdChange={(value) => {
                setUserId(value);
                clearError();
              }}
              userIdPlaceholder="User ID / Ticket No."
              userIdLabel="User ID or Ticket No."
              password={password}
              onPasswordChange={(value) => {
                setPassword(value);
                clearError();
              }}
              status={cardStatus}
              error={errorMessage}
              shakeKey={tiltCount}
              onSubmit={handleLogin}
              success={{ title: "Welcome Back!", subtitle: "Login Successful", note: "Opening dashboard..." }}
            />
          </div>
        )}
      </main>

      <footer className="page relative z-10 flex items-center justify-between py-4 text-xs text-ink-soft sm:text-sm">
        <span>IMS · Durgapur Steel Plant</span>
        <span>All times are in IST</span>
      </footer>
    </div>
  );
}
