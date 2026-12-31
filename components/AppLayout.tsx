"use client";

import { preloadLists } from "@/hooks/useLists";
import * as React from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useSession, signOut } from "next-auth/react";
import {
  ChevronDown,
  ChevronRight,
  Clock,
  FilePlus2,
  Layers,
  LayoutDashboard,
  LogOut,
  Menu,
  Phone,
  Search,
  ShieldAlert,
  SpellCheck,
  BookOpen,
} from "lucide-react";
import { SettingsContext } from "@/context/SettingsContext";
import { useLoading } from "@/context/LoadingContext";
import { SearchContext } from "@/context/SearchContext";
import { AVATAR_ENDPOINT } from "dsp-shared/avatarPicture";
import { isOutsideAccount } from "dsp-shared/outsideAccounts";
import { getCurrentShift } from "@/lib/date-helpers";
import { cn } from "dsp-shared/cn";
import GuideButton from "@/components/guide/GuideButton"; // the "?" that opens the user guide
import SlideTrack from "dsp-shared/SlideTrack"; // the one slow-motion sliding pill of all the apps
import { noteNavigation } from "@/lib/back-nav";
import { navIntent } from "@/lib/nav-warm";
import { usePaxPending } from "@/components/pax/usePaxPending";
import { clearServerRestartPass, clearTabSession } from "@/lib/tabSession";
import {
  AccountMenu,
  Aurora,
  Badge,
  BrandMark,
  DialogClose,
  DialogContent,
  DialogRoot,
  DialogTitle,
  DropdownMenuItem,
  HeaderActions,
  Tooltip,
} from "@/components/ui";

const spellCheckTooltipContent = (
  <div className="space-y-2 text-xs">
    <div>
      <p className="font-semibold">Enable Browser Spell Check</p>
      <p className="mt-0.5 opacity-85">
        Ensure spell check is also enabled in your browser settings.
      </p>
    </div>
    <div className="border-t border-white/15 pt-1.5 dark:border-line">
      <p className="font-semibold">Chrome:</p>
      <p className="opacity-85">Settings → Languages → Spell check</p>
      <p className="mt-1 font-semibold">Firefox:</p>
      <p className="opacity-85">
        Settings → General → Language → Check your spelling as you type
      </p>
    </div>
  </div>
);

interface MenuItemConfig {
  text: string;
  icon: React.ComponentType<{ className?: string }>;
  href: string;
  roles: string[];
  divider?: boolean;
  tone?: "primary" | "violet";
}

const ROLE_DISPLAY: Record<string, string> = {
  admin: "C&IT Admin",
  sys_admin: "System Admin",
  standard: "DSP Employee",
  network_amc: "Network AMC",
  biometric_amc: "Biometric AMC",
  telecom_user: "Telecom Team",
  etl: "ETL Team",
};

const allMenuItems: MenuItemConfig[] = [
  {
    text: "Dashboard",
    icon: LayoutDashboard,
    href: "/",
    roles: [
      "admin",
      "standard",
      "sys_admin",
      "network_amc",
      "biometric_amc",
      "telecom_user",
      "etl",
    ],
  },
  {
    text: "Search & Archive",
    icon: Search,
    href: "/search",
    roles: [
      "admin",
      "standard",
      "sys_admin",
      "network_amc",
      "biometric_amc",
      "telecom_user",
      "etl",
    ],
  },
  {
    text: "Raise Incident",
    icon: FilePlus2,
    href: "/raise",
    roles: ["admin", "standard", "sys_admin"],
  },
  {
    text: "PAX Directory Check",
    icon: Phone,
    href: "/pax-check",
    roles: ["admin", "sys_admin"],
  },
  {
    text: "Pending Incidents (SYS)",
    icon: ShieldAlert,
    href: "/search?category=system&status=open",
    roles: ["sys_admin"],
    divider: true,
    tone: "violet",
  },
  {
    text: "All Incidents (SYS)",
    icon: Layers,
    href: "/search?category=system",
    roles: ["sys_admin"],
    tone: "violet",
  },
];


/** The pill that slides behind the chosen menu entry (dsp-shared/SlideTrack): the card look, with the bright bar at its left edge (the bar is the pill's own ::before, so it slides and stretches with it). The words of the chosen entry are NAV_ON_TEXT. */
const NAV_PILL = {
  sky: "rounded-2xl border border-sky-500/35 bg-gradient-to-r from-sky-500/18 via-cyan-500/10 to-white/40 shadow-[0_0.45rem_1.25rem_-0.45rem_rgb(14_165_233/0.35),0_1px_0_rgb(255_255_255/0.8)_inset] dark:border-sky-400/45 dark:from-sky-500/25 dark:via-sky-500/12 dark:to-transparent dark:shadow-[0_0.5rem_1.5rem_-0.45rem_rgb(14_165_233/0.45),0_1px_0_rgb(255_255_255/0.12)_inset] before:absolute before:bottom-2 before:left-0 before:top-2 before:w-1 before:rounded-r-full before:bg-gradient-to-b before:from-sky-400 before:to-cyan-400 before:shadow-[0_0_0.75rem_rgb(56_189_248/0.9)]",
  violet: "rounded-2xl border border-violet-500/35 bg-gradient-to-r from-violet-500/18 via-indigo-500/10 to-white/40 shadow-[0_0.45rem_1.25rem_-0.45rem_rgb(139_92_246/0.35),0_1px_0_rgb(255_255_255/0.8)_inset] dark:border-violet-400/45 dark:from-violet-500/25 dark:via-violet-500/12 dark:to-transparent dark:shadow-[0_0.5rem_1.5rem_-0.45rem_rgb(139_92_246/0.45),0_1px_0_rgb(255_255_255/0.12)_inset] before:absolute before:bottom-2 before:left-0 before:top-2 before:w-1 before:rounded-r-full before:bg-gradient-to-b before:from-violet-400 before:to-indigo-500 before:shadow-[0_0_0.75rem_rgb(139_92_246/0.9)]",
} as const;
const NAV_ON_TEXT = { sky: "text-sky-950 dark:text-white", violet: "text-violet-950 dark:text-white" } as const;

export default function AppLayout({ children }: { children: React.ReactNode }) {
  const { data: session, status } = useSession();
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { resetSearch, refreshSearch } = React.useContext(SearchContext);
  const { isLoading, setIsLoading } = useLoading();
  const { isSpellcheckEnabled, toggleSpellcheck } =
    React.useContext(SettingsContext);
  const [mobileNavOpen, setMobileNavOpen] = React.useState(false);

  const user = session?.user;

  const logout = React.useCallback(async () => {
    clearTabSession();
    await clearServerRestartPass();
    await signOut({ redirect: false });
    window.location.assign("/login");
  }, []);

  const currentUrl = React.useMemo(() => {
    const params = searchParams.toString();
    return params ? `${pathname}?${params}` : pathname;
  }, [pathname, searchParams]);

  // the back buttons of the pages need to know whether an earlier page of the app exists (lib/back-nav.ts)
  React.useEffect(() => { noteNavigation(currentUrl); }, [currentUrl]);

  const handleLinkClick = (href: string) => {
    setMobileNavOpen(false);
    if (href === "/search") {
      resetSearch();
      return;
    }

    if (currentUrl === href) {
      refreshSearch();
    } else {
      setIsLoading(true);
      router.push(href);
    }
  };

  const visibleMenuItems = allMenuItems.filter((item) =>
    user?.role ? item.roles.includes(user.role) : false
  );
  // the number of PAX numbers waiting for a look, shown on the "PAX Directory Check" item (components/pax/usePaxPending.ts)
  const paxPending = usePaxPending(user?.role === "admin" || user?.role === "sys_admin");

  // The menu items are buttons (router.push), not links, so Next never loaded the next page ahead of the click: the click then waited for the page's code and its data (the Raise Incident page, with its many forms, took long on Vercel).
  // I ask Next to load every page of the menu ahead, once the page is idle (my rule, 2026-12-20).
  const menuHrefs = visibleMenuItems.map((item) => item.href).join("|");
  React.useEffect(() => {
    if (!menuHrefs) return;
    const load = () => {
      menuHrefs.split("|").forEach((href) => { if (href !== "/search") router.prefetch(href); });
      // The two lists the raise form needs are asked for now, so they are in the browser when the form opens (same key and fetcher as the form's).
      preloadLists();
    };
    const w = window as Window & { requestIdleCallback?: (cb: () => void) => number; cancelIdleCallback?: (id: number) => void };
    if (w.requestIdleCallback) { const id = w.requestIdleCallback(load); return () => w.cancelIdleCallback?.(id); }
    const t = window.setTimeout(load, 800);
    return () => window.clearTimeout(t);
  }, [menuHrefs, router]);

  const [currentShift, setCurrentShift] = React.useState(getCurrentShift());
  React.useEffect(() => {
    const intervalId = setInterval(() => {
      const newShift = getCurrentShift();
      if (newShift !== currentShift) {
        setCurrentShift(newShift);
      }
    }, 60000);

    return () => clearInterval(intervalId);
  }, [currentShift]);

  React.useEffect(() => {
    const logoutTimer = setInterval(() => {
      if (user?.role === "admin" && user?.loginShift) {
        const latestShift = getCurrentShift();
        if (latestShift !== user.loginShift) {
          // Said in the browser console (in development it is also written to .browser-console.log, with the time), so that a sign-out is never a mystery.
          console.warn(`[SESSION] admin signed out because the shift changed: signed in during shift ${user.loginShift}, it is shift ${latestShift} now.`);
          logout();
        }
      }
    }, 60000);

    return () => clearInterval(logoutTimer);
  }, [user, logout]);

  if (status === "loading") {
    return null;
  }

  if (!user) {
    return (
      <div className="relative flex min-h-dvh items-center justify-center">
        <Aurora />
        <p className="glass relative z-10 rounded-2xl px-6 py-4 text-base font-semibold text-ink">
          Unauthorized
        </p>
      </div>
    );
  }

  const isMenuItemActive = (href: string) => {
    if (href === "/") return pathname === "/";
    if (href === "/search") {
      return pathname === "/search" && !searchParams.get("category");
    }
    if (href.includes("?")) {
      return currentUrl === href;
    }
    return pathname === href;
  };

  const roleLabel =
    (user.role && ROLE_DISPLAY[user.role]) || "Authorized User";

  const renderSidebarFooter = () => (
    <div className="relative border-t border-sky-500/15 p-3.5 dark:border-sky-400/15">
      <div className="rounded-2xl border border-sky-500/20 bg-white/75 p-3 shadow-[0_1px_0_rgb(255_255_255/0.8)_inset] dark:border-sky-400/20 dark:bg-white/[0.04] dark:shadow-[0_1px_0_rgb(255_255_255/0.08)_inset]">
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-2 text-[0.75rem] font-bold text-ink">
            <span className="size-2 shrink-0 rounded-full bg-emerald-500 shadow-[0_0_0.5rem_rgb(16_185_129/0.8)] dark:bg-emerald-400" />
            {roleLabel}
          </span>
          <span className="rounded-full bg-sky-500/12 px-2 py-0.5 font-mono text-[0.625rem] font-bold text-sky-700 dark:bg-sky-400/15 dark:text-sky-300">
            IST
          </span>
        </div>
        <div className="mt-1.5 flex items-center gap-1.5 text-[0.6875rem] font-medium text-ink-soft">
          <Clock className="size-3.5 shrink-0 text-sky-600/80 dark:text-sky-300/80" />
          <span>All timestamps in IST</span>
        </div>
      </div>
    </div>
  );

  // The inside of the sidebar, for every role: the brand row, the links (they scroll when there are many, as the System Admin's extra ones make), and the role badge fixed at the bottom. The desktop sidebar and the phone drawer both show exactly this, so a change here changes both.
  const renderSidebarBody = () => (
    <>
      <div className="relative flex h-[var(--app-header-h)] shrink-0 items-center border-b border-sky-500/15 px-5 dark:border-sky-400/15">
        <BrandMark title="IMS" subtitle="Durgapur Steel Plant" />
      </div>
      <div className="thin-scroll relative min-h-0 flex-1 overflow-y-auto">{renderNavLinks()}</div>
      {renderSidebarFooter()}
    </>
  );

  const renderNavLinks = () => (
    <SlideTrack as="nav" aria-label="Primary navigation" className="space-y-1.5 px-3.5 py-5">
      <p className="px-2.5 pb-1 text-[0.6875rem] font-bold uppercase tracking-[0.14em] text-ink-soft/75">
        Workspace
      </p>
      {visibleMenuItems.map((item) => {
        const Icon = item.icon;
        const active = isMenuItemActive(item.href);
        const isViolet = item.tone === "violet";

        return (
          <React.Fragment key={item.text}>
            {item.divider && (
              <div className="pb-1 pt-4">
                <div className="mb-3 h-px bg-gradient-to-r from-transparent via-sky-500/25 to-transparent dark:via-sky-400/25" />
                <p className="px-2.5 text-[0.6875rem] font-bold uppercase tracking-[0.14em] text-violet-700/80 dark:text-violet-300/80">
                  System Queue
                </p>
              </div>
            )}
            <button
              type="button"
              data-slide-item
              data-slide-pill={isViolet ? NAV_PILL.violet : NAV_PILL.sky}
              {...(active ? { "aria-current": "page" as const } : {})}
              onClick={() => handleLinkClick(item.href)}
              {...navIntent(item.href)}
              className={cn(
                "press group relative flex w-full cursor-pointer items-center justify-between gap-2.5 overflow-hidden rounded-2xl border px-3 py-2.5 text-left text-[0.875rem] font-semibold disabled:opacity-50",
                active
                  ? cn("border-transparent", isViolet ? NAV_ON_TEXT.violet : NAV_ON_TEXT.sky)
                  : "border-transparent text-ink/80 hover:border-sky-500/20 hover:bg-sky-500/8 hover:text-ink dark:text-ink/85 dark:hover:border-sky-400/20 dark:hover:bg-white/[0.05] dark:hover:text-white"
              )}
            >
              <span className="flex min-w-0 items-center gap-3">
                <span
                  className={cn(
                    "grid size-8.5 shrink-0 place-items-center rounded-xl transition-all duration-200",
                    active
                      ? isViolet
                        ? "bg-gradient-to-br from-violet-400 to-indigo-600 text-white shadow-[0_0.25rem_0.85rem_-0.15rem_rgb(139_92_246/0.65)] ring-1 ring-white/30"
                        : "bg-gradient-to-br from-sky-400 to-blue-600 text-white shadow-[0_0.25rem_0.85rem_-0.15rem_rgb(14_165_233/0.65)] ring-1 ring-white/30"
                      : isViolet
                        ? "bg-violet-500/12 text-violet-700 ring-1 ring-violet-500/20 group-hover:bg-violet-500/20 group-hover:ring-violet-500/40 dark:bg-violet-400/15 dark:text-violet-300 dark:ring-violet-400/25"
                        : "bg-sky-500/12 text-sky-700 ring-1 ring-sky-500/20 group-hover:bg-sky-500/20 group-hover:ring-sky-500/40 dark:bg-sky-400/15 dark:text-sky-300 dark:ring-sky-400/25"
                  )}
                >
                  <Icon className="size-4" />
                </span>
                <span className="block min-w-0 truncate">{item.text}</span>
                {item.href === "/pax-check" && paxPending > 0 && (
                  <span
                    aria-label={`${paxPending} waiting`}
                    title={`${paxPending} PAX ${paxPending === 1 ? "number" : "numbers"} waiting for a look`}
                    className="grid h-[1.25rem] min-w-[1.25rem] shrink-0 place-items-center rounded-full bg-amber-500 px-1.5 text-[0.6875rem] font-extrabold leading-none text-white shadow-sm shadow-amber-500/40"
                  >
                    {paxPending > 99 ? "99+" : paxPending}
                  </span>
                )}
              </span>
              <ChevronRight
                className={cn(
                  "size-4 shrink-0 transition-all duration-200",
                  active
                    ? isViolet
                      ? "text-violet-600 opacity-100 dark:text-violet-300"
                      : "text-sky-600 opacity-100 dark:text-sky-300"
                    : "-translate-x-1 text-ink-soft opacity-0 group-hover:translate-x-0 group-hover:opacity-70"
                )}
              />
            </button>
          </React.Fragment>
        );
      })}
    </SlideTrack>
  );

  return (
    <div className="relative flex min-h-dvh">
      <Aurora variant="app" />

      {/* Desktop persistent glass sidebar: as tall as the window and stuck to its top, so its footer (role badge) stays at the window's bottom-left however far the page is scrolled */}
      <aside className="sticky top-0 z-20 hidden h-dvh self-start w-[var(--app-sidebar-w)] shrink-0 flex-col overflow-hidden border-r border-sky-500/20 bg-gradient-to-b from-sky-50/92 via-white/90 to-cyan-50/88 shadow-[inset_-1px_0_0_rgb(255_255_255/0.8),0.5rem_0_2rem_-1rem_rgb(3_105_161/0.15)] backdrop-blur-xl lg:flex dark:border-sky-400/20 dark:bg-gradient-to-b dark:from-[#0b1f33]/62 dark:via-[#081726]/58 dark:to-[#05101b]/62 dark:shadow-[inset_-1px_0_0_rgb(56_189_248/0.12),1rem_0_2.5rem_-1rem_rgb(0_0_0/0.6)]">
        <span
          aria-hidden
          className="pointer-events-none absolute -left-16 -top-16 size-48 rounded-full bg-sky-400 opacity-15 blur-3xl dark:opacity-25"
        />
        <span
          aria-hidden
          className="pointer-events-none absolute inset-y-8 -right-px w-px bg-gradient-to-b from-transparent via-sky-400/50 to-transparent"
        />
        {renderSidebarBody()}
      </aside>

      {/* Mobile slide-over drawer */}
      <DialogRoot open={mobileNavOpen} onOpenChange={setMobileNavOpen}>
        <DialogContent
          className="!left-0 !top-0 flex !h-dvh !max-h-dvh !w-[var(--app-sidebar-w)] flex-col !translate-x-0 !translate-y-0 !rounded-none !rounded-r-3xl !p-0 bg-gradient-to-b from-sky-50/95 via-white/95 to-cyan-50/92 dark:from-[#0b1f33]/98 dark:via-[#081726]/98 dark:to-[#05101b]"
          variant="drawer"
        >
          <DialogTitle className="sr-only">Navigation Menu</DialogTitle>
          {renderSidebarBody()}
        </DialogContent>
      </DialogRoot>

      {/* Main workspace column */}
      <div className="relative z-10 flex min-w-0 flex-1 flex-col">
        <header className="glass sticky top-0 z-20 flex h-[var(--app-header-h)] items-center justify-between gap-3 rounded-none border-x-0 border-t-0 pl-4 pr-[var(--app-header-pr)] sm:pl-6 lg:pl-8">
          {isLoading && (
            <div className="pointer-events-none absolute inset-x-0 bottom-0 h-0.5 overflow-hidden bg-primary-500/20">
              <div className="h-full w-1/2 animate-[sweep_1.2s_ease-in-out_infinite] bg-gradient-to-r from-transparent via-primary-500 to-transparent" />
            </div>
          )}

          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              aria-label="Open navigation menu"
              className="dsp-tap grid size-10 shrink-0 cursor-pointer place-items-center rounded-xl border border-line bg-card-solid/70 text-ink lg:hidden"
            >
              <Menu className="size-5" />
            </button>

            <div className="lg:hidden">
              <BrandMark compact />
            </div>

            <div className="min-w-0">
              <h1 className="truncate font-heading text-lg font-bold text-ink sm:text-xl">
                Incident Management System - DSP
              </h1>
              {user.role === "admin" && (
                <div className="mt-0.5 flex items-center gap-2">
                  <Badge tone="secondary" className="px-2.5 py-0.5 text-[0.6875rem]">
                    Current Shift: <span className="font-bold">{currentShift}</span>
                  </Badge>
                </div>
              )}
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-3.5 sm:gap-4">
          <GuideButton />
          <HeaderActions>
            <AccountMenu name={user.name} ticketNo={user.ticketNo} pictureEndpoint={isOutsideAccount(user) ? null : AVATAR_ENDPOINT} onSignOut={logout}>
              <Tooltip content={spellCheckTooltipContent} side="left">
                <DropdownMenuItem
                  onSelect={(e) => {
                    e.preventDefault();
                    toggleSpellcheck();
                  }}
                  className="justify-between"
                >
                  <span className="flex items-center gap-2.5">
                    <SpellCheck className="size-4 text-ink-soft" />
                    Spell Check
                  </span>
                  <span
                    role="switch"
                    aria-checked={isSpellcheckEnabled}
                    className={cn(
                      "inline-flex h-5 w-9 items-center rounded-full p-0.5 transition-colors",
                      isSpellcheckEnabled ? "bg-primary-600" : "bg-neutral-400/50"
                    )}
                  >
                    <span className={cn("size-4 rounded-full bg-white shadow transition-transform", isSpellcheckEnabled && "translate-x-4")} />
                  </span>
                </DropdownMenuItem>
              </Tooltip>
              {/* The developer reference (/developers, built by scripts/docs/build-api-docs.mjs): for the staff, not for a vendor's shared sign-in. It opens in a new tab, and a plain link is right: the route is a handler, not a page. */}
              {!isOutsideAccount(user) && (
                <DropdownMenuItem asChild>
                  <a href="/developers" target="_blank" rel="noopener noreferrer" data-developer-reference>
                    <BookOpen className="size-4 text-ink-soft" aria-hidden />
                    Developer reference
                  </a>
                </DropdownMenuItem>
              )}
            </AccountMenu>
          </HeaderActions>
          </div>
        </header>

        <main className="mx-auto w-full max-w-[84rem] flex-1 px-4 py-[var(--app-main-py)] sm:px-6 lg:px-8">
          {children}
        </main>
      </div>
    </div>
  );
}
