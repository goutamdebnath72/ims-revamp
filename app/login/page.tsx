"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { signIn, signOut, useSession } from "next-auth/react";
import toast from "react-hot-toast";
import LoginInfoPanel from "@/components/LoginInfoPanel";
import { Aurora, BrandMark, ThemeToggle } from "@/components/ui";
import { NeuLoginCard, NEU_SUCCESS_MS, type NeuLoginStatus } from "@/components/login";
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

  React.useEffect(() => {
    router.prefetch("/");
    // The timer behind the green side is deliberately NOT cleared here: the transition that opens the next page waits for it, and a transition that never ends would hold every later navigation.
  }, [router]);

  // If /login opens with a stale cookie after closing an earlier tab/browser without logout,
  // auto-clear the abandoned session so the app stays cleanly logged out.
  React.useEffect(() => {
    if (status !== "authenticated" || isSubmitting || isSuccess) return;
    if (window.sessionStorage.getItem(TAB_AUTH_KEY) === "1") return;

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
        .catch(() => {});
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
      const result = await signIn("credentials", {
        redirect: false,
        ticketNo: userId.trim(),
        password,
      });

      if (result?.error) {
        setPassword("");
        triggerTiltError("Invalid User ID or password.");
        setIsSubmitting(false);
      } else if (result?.ok) {
        markTabSessionAuthorized();
        setIsSuccess(true);
        // The green side stays for as long as the card says (the turn, the tick drawing itself, a short hold), and the next page is loaded BEHIND it, so it appears the moment that time is up.
        // The navigation to the dashboard starts at once, in parallel with the saved-draft check (a database read that takes about half a second): waiting for the check first put the whole page load (request, code, render) after it and made the dashboard late.
        // React keeps the old page (the card) on screen while a transition is open, and shows the new page when it closes. If the check finds a draft to resume, the navigation is pointed at that step before the transition closes, so the dashboard is never seen.
        // The action also waits for the check, so a slow check holds the card longer rather than flashing the wrong page.
        const shownFor = new Promise<void>((resolve) => window.setTimeout(resolve, NEU_SUCCESS_MS));
        const draftCheck = fetch("/api/raise-draft", {
          credentials: "same-origin",
        })
          .then(async (res) => {
            if (!res.ok) return null;
            const body = (await res.json()) as { draft?: { resumable?: boolean } | null };
            return body?.draft?.resumable ? "/raise?resume=1" : null;
          })
          .catch(() => null);
        await updateSession();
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
      toast.error(msg);
      setIsSubmitting(false);
    }
  };

  const cardStatus: NeuLoginStatus = isSuccess ? "success" : isSubmitting ? "submitting" : "idle";
  const clearError = () => setErrorMessage(null);

  return (
    <div className="relative flex min-h-dvh flex-col">
      <Aurora />

      <header className="page relative z-10 flex items-center justify-between py-5">
        <BrandMark title="IMS" subtitle="Durgapur Steel Plant" />
        <ThemeToggle />
      </header>

      <main className="page relative z-10 flex flex-1 items-center py-4 lg:py-6">
        <div className="flex w-full flex-col items-center justify-between gap-8 lg:flex-row lg:items-center lg:px-4 xl:pl-14 xl:pr-16">
          <div className="order-2 flex w-full min-w-0 flex-1 max-w-[46.5rem] lg:order-1">
            <LoginInfoPanel />
          </div>

          <NeuLoginCard
            className="order-1 lg:order-2"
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
      </main>

      <footer className="page relative z-10 flex items-center justify-between py-4 text-xs text-ink-soft sm:text-sm">
        <span>IMS · Durgapur Steel Plant</span>
        <span>All times are in IST</span>
      </footer>
    </div>
  );
}
