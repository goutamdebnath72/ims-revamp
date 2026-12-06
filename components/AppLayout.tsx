"use client";

import * as React from "react";
import Image from "next/image";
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
  Search,
  ShieldAlert,
  SpellCheck,
} from "lucide-react";
import { SettingsContext } from "@/context/SettingsContext";
import { useLoading } from "@/context/LoadingContext";
import { SearchContext } from "@/context/SearchContext";
import { getCurrentShift } from "@/lib/date-helpers";
import { cn } from "@/lib/cn";
import { clearServerRestartPass, clearTabSession } from "@/lib/tabSession";
import {
  Aurora,
  Badge,
  BrandMark,
  DialogClose,
  DialogContent,
  DialogRoot,
  DialogTitle,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
  ThemeToggle,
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

  const usesSailPhotoAvatar =
    user.role !== undefined &&
    ["admin", "sys_admin", "standard"].includes(user.role);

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

  const renderNavLinks = () => (
    <nav aria-label="Primary navigation" className="space-y-1.5 px-3.5 py-5">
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
              disabled={isLoading}
              onClick={() => handleLinkClick(item.href)}
              className={cn(
                "press group relative flex w-full cursor-pointer items-center justify-between gap-2.5 overflow-hidden rounded-2xl border px-3 py-2.5 text-left text-[0.875rem] font-semibold transition-all duration-200 disabled:opacity-50",
                active
                  ? isViolet
                    ? "border-violet-500/35 bg-gradient-to-r from-violet-500/18 via-indigo-500/10 to-white/40 text-violet-950 shadow-[0_0.45rem_1.25rem_-0.45rem_rgb(139_92_246/0.35),0_1px_0_rgb(255_255_255/0.8)_inset] dark:border-violet-400/45 dark:from-violet-500/25 dark:via-violet-500/12 dark:to-transparent dark:text-white dark:shadow-[0_0.5rem_1.5rem_-0.45rem_rgb(139_92_246/0.45),0_1px_0_rgb(255_255_255/0.12)_inset]"
                    : "border-sky-500/35 bg-gradient-to-r from-sky-500/18 via-cyan-500/10 to-white/40 text-sky-950 shadow-[0_0.45rem_1.25rem_-0.45rem_rgb(14_165_233/0.35),0_1px_0_rgb(255_255_255/0.8)_inset] dark:border-sky-400/45 dark:from-sky-500/25 dark:via-sky-500/12 dark:to-transparent dark:text-white dark:shadow-[0_0.5rem_1.5rem_-0.45rem_rgb(14_165_233/0.45),0_1px_0_rgb(255_255_255/0.12)_inset]"
                  : "border-transparent text-ink/80 hover:border-sky-500/20 hover:bg-sky-500/8 hover:text-ink dark:text-ink/85 dark:hover:border-sky-400/20 dark:hover:bg-white/[0.05] dark:hover:text-white"
              )}
            >
              {active && (
                <span
                  aria-hidden
                  className={cn(
                    "absolute bottom-2 left-0 top-2 w-1 rounded-r-full",
                    isViolet
                      ? "bg-gradient-to-b from-violet-400 to-indigo-500 shadow-[0_0_0.75rem_rgb(139_92_246/0.9)]"
                      : "bg-gradient-to-b from-sky-400 to-cyan-400 shadow-[0_0_0.75rem_rgb(56_189_248/0.9)]"
                  )}
                />
              )}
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
                <span className="truncate">{item.text}</span>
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
    </nav>
  );

  return (
    <div className="relative flex min-h-dvh">
      <Aurora variant="app" />

      {/* Desktop persistent glass sidebar */}
      <aside className="relative z-20 hidden w-[17.25rem] shrink-0 flex-col overflow-hidden border-r border-sky-500/20 bg-gradient-to-b from-sky-50/92 via-white/90 to-cyan-50/88 shadow-[inset_-1px_0_0_rgb(255_255_255/0.8),0.5rem_0_2rem_-1rem_rgb(3_105_161/0.15)] backdrop-blur-xl lg:flex dark:border-sky-400/20 dark:bg-gradient-to-b dark:from-[#0b1f33]/62 dark:via-[#081726]/58 dark:to-[#05101b]/62 dark:shadow-[inset_-1px_0_0_rgb(56_189_248/0.12),1rem_0_2.5rem_-1rem_rgb(0_0_0/0.6)]">
        <span
          aria-hidden
          className="pointer-events-none absolute -left-16 -top-16 size-48 rounded-full bg-sky-400 opacity-15 blur-3xl dark:opacity-25"
        />
        <span
          aria-hidden
          className="pointer-events-none absolute inset-y-8 -right-px w-px bg-gradient-to-b from-transparent via-sky-400/50 to-transparent"
        />
        <div className="relative flex h-[4.5rem] items-center border-b border-sky-500/15 px-5 dark:border-sky-400/15">
          <BrandMark title="IMS" subtitle="Durgapur Steel Plant" />
        </div>
        <div className="thin-scroll relative flex-1 overflow-y-auto">
          {renderNavLinks()}
        </div>
        {renderSidebarFooter()}
      </aside>

      {/* Mobile slide-over drawer */}
      <DialogRoot open={mobileNavOpen} onOpenChange={setMobileNavOpen}>
        <DialogContent
          className="!left-0 !top-0 flex !h-dvh !max-h-dvh !w-[17.25rem] flex-col !translate-x-0 !translate-y-0 !rounded-none !rounded-r-3xl !p-0 bg-gradient-to-b from-sky-50/95 via-white/95 to-cyan-50/92 dark:from-[#0b1f33]/98 dark:via-[#081726]/98 dark:to-[#05101b]"
          showClose
        >
          <DialogTitle className="sr-only">Navigation Menu</DialogTitle>
          <div className="flex h-[4.5rem] items-center border-b border-sky-500/15 px-5 dark:border-sky-400/15">
            <BrandMark title="IMS" subtitle="Durgapur Steel Plant" />
          </div>
          <div className="thin-scroll flex-1 overflow-y-auto">
            {renderNavLinks()}
          </div>
          {renderSidebarFooter()}
        </DialogContent>
      </DialogRoot>

      {/* Main workspace column */}
      <div className="relative z-10 flex min-w-0 flex-1 flex-col">
        <header className="glass sticky top-0 z-20 flex h-[4.5rem] items-center justify-between gap-3 rounded-none border-x-0 border-t-0 px-4 sm:px-6 lg:px-8">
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
              className="grid size-10 shrink-0 cursor-pointer place-items-center rounded-xl border border-line bg-card-solid/70 text-ink lg:hidden"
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
            <ThemeToggle variant="vivid" />

            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  type="button"
                  className="press flex h-11 cursor-pointer items-center justify-between gap-3 rounded-2xl border border-sky-500/25 bg-white/85 pl-1.5 pr-3.5 text-left shadow-[0_1px_0_rgb(255_255_255/0.9)_inset,0_0.35rem_1rem_-0.4rem_rgb(3_105_161/0.18)] backdrop-blur-md transition hover:border-primary-500/50 hover:bg-white focus-visible:outline-2 focus-visible:outline-primary-500 sm:min-w-[13.5rem] sm:pl-2 sm:pr-4 dark:border-sky-400/25 dark:bg-gradient-to-r dark:from-sky-950/75 dark:to-[#0b1f33]/90 dark:shadow-[0_1px_0_rgb(255_255_255/0.1)_inset,0_0.5rem_1.25rem_-0.4rem_rgb(0_0_0/0.55)] dark:hover:border-sky-400/55"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    {usesSailPhotoAvatar ? (
                      <span className="size-8 shrink-0 overflow-hidden rounded-xl border border-line bg-white">
                        <Image
                          src="/purple_more_thicker.png"
                          alt={user.name || "User"}
                          width={40}
                          height={40}
                          className="size-full object-cover"
                        />
                      </span>
                    ) : (
                      <span className="grid size-8 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-primary-400 to-primary-700 font-heading text-base font-bold text-white">
                        {user.name ? user.name.charAt(0).toUpperCase() : "?"}
                      </span>
                    )}
                    <span className="hidden max-w-[14rem] sm:block">
                      <span className="block truncate text-[0.6875rem] font-medium leading-tight text-ink-soft">
                        Welcome
                      </span>
                      <span className="block truncate text-[0.875rem] font-semibold leading-tight text-ink">
                        {user.name?.toUpperCase()}
                      </span>
                    </span>
                  </div>
                  <ChevronDown className="size-4 shrink-0 text-ink-soft" />
                </button>
              </DropdownMenuTrigger>

              <DropdownMenuContent className="w-64">
                <div className="border-b border-line px-3 pb-2.5 pt-1.5">
                  <p className="truncate text-sm font-semibold text-ink">
                    {user.name || "Employee"}
                  </p>
                  {user.ticketNo && (
                    <p className="font-mono text-xs text-ink-soft">
                      Ticket {user.ticketNo}
                    </p>
                  )}
                </div>

                <Tooltip content={spellCheckTooltipContent} side="left">
                  <DropdownMenuItem
                    onSelect={(e) => {
                      e.preventDefault();
                      toggleSpellcheck();
                    }}
                    className="mt-1 justify-between"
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
                        isSpellcheckEnabled
                          ? "bg-primary-600"
                          : "bg-neutral-400/50"
                      )}
                    >
                      <span
                        className={cn(
                          "size-4 rounded-full bg-white shadow transition-transform",
                          isSpellcheckEnabled && "translate-x-4"
                        )}
                      />
                    </span>
                  </DropdownMenuItem>
                </Tooltip>

                <DropdownMenuSeparator />

                <DropdownMenuItem
                  onSelect={logout}
                  className="text-red-600 dark:text-red-300 data-[highlighted]:bg-red-500/10 data-[highlighted]:text-red-700 dark:data-[highlighted]:text-red-200"
                >
                  <LogOut className="size-4" />
                  Logout
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </header>

        <main className="mx-auto w-full max-w-[84rem] flex-1 px-4 py-6 sm:px-6 lg:px-8">
          {children}
        </main>
      </div>
    </div>
  );
}
