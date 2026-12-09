"use client";

import * as React from "react";
import { signOut, useSession } from "next-auth/react";
import { usePathname } from "next/navigation";
import {
  clearTabSession,
  registerTabLifecycle,
  verifyTabSessionDetailed,
} from "@/lib/tabSession";

export default function AuthGuard({ children }: { children: React.ReactNode }) {
  const { data: session, status } = useSession();
  const pathname = usePathname();
  const [tabCheck, setTabCheck] = React.useState<
    "checking" | "authorized" | "denied"
  >("checking");
  const signingOutRef = React.useRef(false);

  const user = session?.user;
  // The effect depends on WHETHER there is a user, not on the session object: NextAuth hands out a new object on every refetch (window focus), and each re-run would cancel a check that is already in flight (and with it the restart-pass redirect).
  const hasUser = Boolean(user);

  React.useEffect(() => {
    if (pathname === "/login") {
      setTabCheck("authorized");
      return;
    }

    if (status === "loading") return;

    if (status === "unauthenticated" || !hasUser) {
      clearTabSession();
      setTabCheck("denied");
      if (!signingOutRef.current) {
        signingOutRef.current = true;
        window.location.replace("/login");
      }
      return;
    }

    let cancelled = false;
    let cleanupLifecycle: (() => void) | undefined;

    verifyTabSessionDetailed().then(({ allowed, redirectTo }) => {
      if (cancelled) return;
      if (!allowed) {
        console.warn("[SESSION] signed out by the tab guard: this tab carries no sign-in mark, no other IMS tab answered, and no restart pass was waiting (lib/tabSession.ts).");
        setTabCheck("denied");
        if (!signingOutRef.current) {
          signingOutRef.current = true;
          clearTabSession();
          signOut({ redirect: false })
            .catch(() => {})
            .finally(() => {
              window.location.replace("/login");
            });
        }
        return;
      }

      // The pass sends a person who opened the home page to the saved step; a deep link (an incident, the search page) is respected.
      if (redirectTo && pathname === "/") {
        window.location.replace(redirectTo);
        return;
      }

      setTabCheck("authorized");
      cleanupLifecycle = registerTabLifecycle(() => {
        if (!signingOutRef.current) {
          signingOutRef.current = true;
          window.location.replace("/login");
        }
      });
    });

    return () => {
      cancelled = true;
      cleanupLifecycle?.();
    };
  }, [pathname, status, hasUser]);

  if (pathname === "/login") {
    return <>{children}</>;
  }

  if (status === "loading" || tabCheck !== "authorized" || !user) {
    return null;
  }

  return <>{children}</>;
}
