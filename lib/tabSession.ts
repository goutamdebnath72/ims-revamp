// Client-side per-tab session guard.
// Ensures closing the browser or closing the last app tab without signing out
// clears the session when the app is opened next, while preserving in-tab
// refreshes (F5/Cmd+R), client-side navigation, SSO /enter opens, and sibling tabs.

export const TAB_AUTH_KEY = "ims.tabAuth";
export const TAB_UNLOAD_AT_KEY = "ims.tabUnloadAt";
export const FRESH_ENTER_COOKIE = "ims.fresh-enter";
const TAB_CHANNEL_NAME = "ims-tab-session-sync";

// Maximum gap between `pagehide` and a browser `reload` event to still count as an
// interactive F5/Cmd+R refresh rather than Chrome restoring a closed session later.
const RELOAD_GRACE_MS = 4000;

export function markTabSessionAuthorized(): void {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.setItem(TAB_AUTH_KEY, "1");
    window.sessionStorage.removeItem(TAB_UNLOAD_AT_KEY);
  } catch {
    // Ignore storage access errors in restricted contexts.
  }
}

export function clearTabSession(): void {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.removeItem(TAB_AUTH_KEY);
    window.sessionStorage.removeItem(TAB_UNLOAD_AT_KEY);
  } catch {
    // Ignore storage access errors.
  }
  if (typeof BroadcastChannel !== "undefined") {
    try {
      const ch = new BroadcastChannel(TAB_CHANNEL_NAME);
      ch.postMessage({ type: "IMS_LOGOUT" });
      ch.close();
    } catch {
      // Ignore BroadcastChannel errors.
    }
  }
}

function consumeFreshEnterCookie(): boolean {
  if (typeof document === "undefined") return false;
  const cookies = document.cookie ? document.cookie.split(";") : [];
  const hasFreshCookie = cookies.some((entry) => {
    const [rawKey, ...rest] = entry.split("=");
    return (
      rawKey?.trim() === FRESH_ENTER_COOKIE &&
      rest.join("=").trim() === "1"
    );
  });
  if (!hasFreshCookie) return false;

  document.cookie = `${FRESH_ENTER_COOKIE}=; Path=/; Max-Age=0; SameSite=Lax`;
  return true;
}

function pingLiveSiblingTab(timeoutMs = 75): Promise<boolean> {
  if (typeof BroadcastChannel === "undefined") {
    return Promise.resolve(false);
  }

  return new Promise((resolve) => {
    let settled = false;
    let channel: BroadcastChannel | null = null;
    const finish = (value: boolean) => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timer);
      try {
        channel?.close();
      } catch {
        // Ignore close errors.
      }
      resolve(value);
    };

    const timer = window.setTimeout(() => finish(false), timeoutMs);
    try {
      channel = new BroadcastChannel(TAB_CHANNEL_NAME);
      channel.onmessage = (event: MessageEvent<{ type?: string }>) => {
        if (event.data?.type === "IMS_TAB_PONG") {
          finish(true);
        }
      };
      channel.postMessage({ type: "IMS_TAB_PING" });
    } catch {
      finish(false);
    }
  });
}

function getNavigationType(): string {
  if (typeof performance === "undefined" || !performance.getEntriesByType) {
    return "navigate";
  }
  const nav = performance.getEntriesByType("navigation")[0] as
    | PerformanceNavigationTiming
    | undefined;
  return nav?.type ?? "navigate";
}

/** The moment THIS page's navigation began (epoch ms). */
function pageStartedAt(): number {
  return typeof performance !== "undefined" && performance.timeOrigin ? performance.timeOrigin : Date.now();
}

/**
 * Is this page load the person's own doing in the same tab: a reload (F5, Cmd+R, or the dev server's full reload after a code change), or a full-page jump from another IMS page (the browser's fall-back when a soft page change fails,
 * which happens when the server is slow or busy, as it is on the first visit to a page in development)? Yes when the browser says "reload", or "navigate" from a page of this same site, AND the old page went away just before this navigation began.
 * The gap is measured to the START of the navigation, never to "now": how long the new page then takes to load (a slow network, or the dev server compiling on the first request, which took 5 to 25 seconds) is not the person's doing.
 * Measured to "now", a slow load was taken for a browser restoring an old session and signed the person out within seconds of signing in. A closed tab that is reopened, or a restored browser session, has no such referrer and a long gap.
 */
export function isInteractiveReload(navType: string, unloadAt: number, navigationStartedAt: number, fromThisSite = false): boolean {
  return (navType === "reload" || (navType === "navigate" && fromThisSite)) && navigationStartedAt - unloadAt <= RELOAD_GRACE_MS;
}

/** Did this page load come from another page of my own site (the referrer is an IMS page)? */
function cameFromThisSite(): boolean {
  try {
    return Boolean(document.referrer) && new URL(document.referrer).origin === window.location.origin;
  } catch {
    return false;
  }
}

export interface TabSessionVerificationResult {
  allowed: boolean;
  redirectTo?: string;
}

async function consumeServerRestartPass(): Promise<string | null> {
  try {
    const res = await fetch("/api/raise-draft/restart-pass", {
      method: "POST",
      credentials: "same-origin",
    });
    if (!res.ok) return null;
    const data = (await res.json()) as {
      allowed?: boolean;
      redirectTo?: string;
    };
    return data.allowed ? data.redirectTo ?? "/raise?resume=1" : null;
  } catch {
    return null;
  }
}

/** Cancels an armed restart pass (called on sign-out). It used to POST to the CONSUME endpoint; it now has its own DELETE, and a time limit so a slow server cannot hold the sign-out. */
export async function clearServerRestartPass(): Promise<void> {
  if (typeof window === "undefined") return;
  try {
    await fetch("/api/raise-draft/restart-pass", {
      method: "DELETE",
      credentials: "same-origin",
      signal: AbortSignal.timeout(3000),
    });
  } catch {
    // Ignore network errors and timeouts during sign-out.
  }
}

// One page load must ask the server about the restart pass ONCE. AuthGuard's effect can run twice in a row (React strict mode in development, a fast pathname change); two checks racing for the single-use pass would let one win and sign the person out on the other.
let verificationInFlight: Promise<TabSessionVerificationResult> | null = null;

export function verifyTabSessionDetailed(): Promise<TabSessionVerificationResult> {
  if (!verificationInFlight) {
    verificationInFlight = runTabSessionVerification().finally(() => {
      verificationInFlight = null;
    });
  }
  return verificationInFlight;
}

async function runTabSessionVerification(): Promise<TabSessionVerificationResult> {
  if (typeof window === "undefined") return { allowed: false };

  if (consumeFreshEnterCookie()) {
    markTabSessionAuthorized();
    return { allowed: true };
  }

  let hasTabAuth = false;
  let unloadAt = 0;
  try {
    hasTabAuth = window.sessionStorage.getItem(TAB_AUTH_KEY) === "1";
    unloadAt = Number(window.sessionStorage.getItem(TAB_UNLOAD_AT_KEY) || "0");
    window.sessionStorage.removeItem(TAB_UNLOAD_AT_KEY);
  } catch {
    return { allowed: false };
  }

  if (hasTabAuth) {
    if (unloadAt > 0) {
      // If `pagehide` ran earlier on a non-reload (e.g. reopened closed tab) or too long ago
      // (e.g. browser session restore), clear local tab auth and fall through to check
      // sibling tabs or an explicit single-use PC Restart Pass.
      if (!isInteractiveReload(getNavigationType(), unloadAt, pageStartedAt(), cameFromThisSite())) {
        try {
          window.sessionStorage.removeItem(TAB_AUTH_KEY);
          window.sessionStorage.removeItem(TAB_UNLOAD_AT_KEY);
        } catch {
          // Ignore storage errors.
        }
      } else {
        return { allowed: true };
      }
    } else {
      return { allowed: true };
    }
  }

  const siblingAlive = await pingLiveSiblingTab();
  if (siblingAlive) {
    markTabSessionAuthorized();
    return { allowed: true };
  }

  const restartRedirect = await consumeServerRestartPass();
  if (restartRedirect) {
    markTabSessionAuthorized();
    return { allowed: true, redirectTo: restartRedirect };
  }

  clearTabSession();
  return { allowed: false };
}

export async function verifyTabSession(): Promise<boolean> {
  const res = await verifyTabSessionDetailed();
  return res.allowed;
}

export function registerTabLifecycle(onRemoteLogout: () => void): () => void {
  if (typeof window === "undefined") return () => {};

  const markUnload = () => {
    try {
      if (window.sessionStorage.getItem(TAB_AUTH_KEY) === "1") {
        window.sessionStorage.setItem(TAB_UNLOAD_AT_KEY, String(Date.now()));
      }
    } catch {
      // Ignore storage access errors.
    }
  };

  window.addEventListener("pagehide", markUnload);

  let channel: BroadcastChannel | null = null;
  if (typeof BroadcastChannel !== "undefined") {
    try {
      channel = new BroadcastChannel(TAB_CHANNEL_NAME);
      channel.onmessage = (event: MessageEvent<{ type?: string }>) => {
        if (event.data?.type === "IMS_TAB_PING") {
          try {
            if (window.sessionStorage.getItem(TAB_AUTH_KEY) === "1") {
              channel?.postMessage({ type: "IMS_TAB_PONG" });
            }
          } catch {
            // Ignore storage access errors.
          }
        } else if (event.data?.type === "IMS_LOGOUT") {
          try {
            window.sessionStorage.removeItem(TAB_AUTH_KEY);
            window.sessionStorage.removeItem(TAB_UNLOAD_AT_KEY);
          } catch {
            // Ignore storage access errors.
          }
          onRemoteLogout();
        }
      };
    } catch {
      channel = null;
    }
  }

  return () => {
    window.removeEventListener("pagehide", markUnload);
    try {
      channel?.close();
    } catch {
      // Ignore close errors.
    }
  };
}
