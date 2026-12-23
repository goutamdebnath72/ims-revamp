"use client";

// components/login/useSignIn.ts
//
// THE SIGN-IN ACTION OF THE PAGE: the two fields, the error and its wobble, the card's status, and what happens on the click (the password check, the green side, and opening the next page behind it).
// The page only draws; the reasons for every wait below are here, once.
import * as React from "react";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { notify } from "@/context/NotificationContext";
import { neuSuccessHoldMs, type NeuLoginStatus } from "dsp-shared/login";
import { announceSignIn, signInWithCredentials, warmSignIn } from "dsp-shared/directSignIn";
import { markTabSessionAuthorized } from "@/lib/tabSession";
import type { SignedOutWait } from "./useLoginEntry";

/** A failed session read never holds the green card longer than this. */
const SESSION_READ_LIMIT_MS = 3000;

export function useSignIn(clearing: SignedOutWait) {
  const router = useRouter();
  const { status } = useSession();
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
      await clearing.current; // an old session's background sign-out must finish first, or it would wipe the new session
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
        const draftCheck = fetch("/api/raise-draft", { credentials: "same-origin" })
          .then(async (res) => {
            if (!res.ok) return null;
            const body = (await res.json()) as { draft?: { resumable?: boolean } | null };
            return body?.draft?.resumable ? "/raise?resume=1" : null;
          })
          .catch(() => null);
        // The session provider of this page still believes nobody is signed in: tell it to fetch the session, and wait for it (the dashboard's guard would send a person it thinks is signed out back here). A limit keeps a failed fetch from holding the card.
        const sessionFetched = new Promise<void>((resolve) => {
          sessionKnown.current = resolve;
          window.setTimeout(resolve, SESSION_READ_LIMIT_MS);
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

  return {
    userId,
    password,
    errorMessage,
    tiltCount,
    cardStatus,
    busy: isSubmitting || isSuccess,
    handleLogin,
    changeUserId: (value: string) => {
      setUserId(value);
      setErrorMessage(null);
    },
    changePassword: (value: string) => {
      setPassword(value);
      setErrorMessage(null);
    },
  };
}
