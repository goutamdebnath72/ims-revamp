"use client";

// components/login/useLogin.ts
//
// THE WHOLE BEHAVIOUR OF THE SIGN-IN PAGE IN ONE CALL, so the page itself only draws: `useLoginEntry` (may the card be shown yet) and `useSignIn` (what the click does).
// They share one promise (`clearing`): the background sign-out of a stale session, which the click waits for.
import * as React from "react";
import { useLoginEntry } from "./useLoginEntry";
import { useSignIn } from "./useSignIn";

export function useLogin() {
  const clearing = React.useRef<Promise<void>>(Promise.resolve());
  const signIn = useSignIn(clearing);
  const open = useLoginEntry(signIn.busy, clearing);
  return { ...signIn, showCard: open || signIn.busy };
}
