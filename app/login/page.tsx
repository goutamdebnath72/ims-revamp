"use client";

import * as React from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { signIn, useSession } from "next-auth/react";
import {
  Check,
  Eye,
  EyeOff,
  Loader2,
  LockKeyhole,
  UserRound,
} from "lucide-react";
import toast from "react-hot-toast";
import LoginInfoPanel from "@/components/LoginInfoPanel";
import { Aurora, BrandMark, ThemeToggle } from "@/components/ui";
import { cn } from "@/lib/cn";

export default function LoginPage() {
  const router = useRouter();
  const { update: updateSession } = useSession();
  const [showPw, setShowPw] = React.useState(false);
  const [userId, setUserId] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [capsLock, setCapsLock] = React.useState(false);
  const [errorMessage, setErrorMessage] = React.useState<string | null>(null);
  const [fieldError, setFieldError] = React.useState(false);
  const [tiltCount, setTiltCount] = React.useState(0);
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const [isSuccess, setIsSuccess] = React.useState(false);
  const redirectTimerRef = React.useRef<number | null>(null);

  React.useEffect(() => {
    router.prefetch("/");
    return () => {
      if (redirectTimerRef.current !== null) {
        window.clearTimeout(redirectTimerRef.current);
      }
    };
  }, [router]);

  const handleKeyState = (e: React.KeyboardEvent<HTMLInputElement>) => {
    setCapsLock(e.getModifierState("CapsLock"));
  };

  const triggerTiltError = (msg: string) => {
    setErrorMessage(msg);
    setFieldError(true);
    setTiltCount((n) => n + 1);
  };

  const handleLogin = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isSubmitting || isSuccess) return;

    if (!userId.trim() || !password) {
      triggerTiltError("Please enter your User ID and password.");
      return;
    }

    setIsSubmitting(true);
    setFieldError(false);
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
        setIsSuccess(true);
        const minFlipDelay = new Promise<void>((resolve) => {
          redirectTimerRef.current = window.setTimeout(resolve, 1200);
        });
        await Promise.all([updateSession(), minFlipDelay]);
        router.replace("/");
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

          <div className="order-1 w-[min(100%,28rem)] shrink-0 [perspective:80rem] sm:w-[29.5rem] lg:order-2 lg:w-[28rem] xl:w-[29.5rem]">
            <div
              className={cn(
                "relative aspect-square w-full transition-transform duration-700 [transform-style:preserve-3d] [transition-timing-function:cubic-bezier(0.22,1.12,0.36,1)]",
                isSuccess && "[transform:rotateY(180deg)]"
              )}
            >
              {/* Front surface: Embossed circular Sign In card */}
              <div
                aria-hidden={isSuccess}
                className={cn(
                  "neu-circle absolute inset-0 flex flex-col items-center justify-center rounded-full px-6 py-6 [backface-visibility:hidden] [-webkit-backface-visibility:hidden] sm:px-8",
                  isSuccess && "pointer-events-none"
                )}
              >
                <div className="flex w-full max-w-[16.25rem] flex-col items-center sm:max-w-[17.25rem]">
                  <div className="-mt-3.5 mb-2.5 grid size-[5.5rem] place-items-center rounded-full bg-white shadow-[0_0_0_0.16rem_rgb(255_255_255/0.85),0_0.35rem_1rem_rgb(110_140_175/0.3)] dark:shadow-[0_0_0_0.16rem_rgb(186_230_253/0.25),0_0.45rem_1.25rem_rgb(0_0_0/0.75),0_0_1.1rem_rgb(56_189_248/0.28)]">
                    <Image
                      src="/sail-logo.png"
                      alt="SAIL"
                      width={686}
                      height={720}
                      priority
                      className="h-auto w-[68%] -translate-y-[4%] object-contain"
                    />
                  </div>

                  <h1 className="font-heading text-[1.35rem] font-extrabold tracking-[0.08em] text-ink">
                    SIGN IN
                  </h1>
                  <p className="mt-0.5 text-[0.75rem] font-semibold tracking-wide text-ink-soft">
                    IMS · Durgapur Steel Plant
                  </p>

                  <form
                    onSubmit={handleLogin}
                    className="mt-4 w-full"
                    noValidate
                  >
                    <div
                      key={tiltCount}
                      className={cn(
                        "space-y-3",
                        tiltCount > 0 && "animate-[neu-tilt_0.48s_ease-in-out]"
                      )}
                    >
                      <div
                        className={cn(
                          "flex h-[2.75rem] items-center gap-2.5 rounded-full px-4",
                          fieldError ? "neu-well-error" : "neu-well"
                        )}
                      >
                        <UserRound className="size-4 shrink-0 text-primary-600/80 dark:text-sky-300" />
                        <input
                          id="userId"
                          name="username"
                          type="text"
                          autoComplete="username"
                          autoFocus
                          maxLength={32}
                          value={userId}
                          onChange={(e) => {
                            setUserId(e.target.value);
                            if (fieldError) setFieldError(false);
                            if (errorMessage) setErrorMessage(null);
                          }}
                          placeholder="User ID / Ticket No."
                          aria-label="User ID or Ticket No."
                          className="w-full bg-transparent text-[0.875rem] font-medium text-ink outline-none placeholder:text-ink-soft/75 dark:text-white dark:placeholder:text-sky-100/65"
                        />
                      </div>

                      <div
                        className={cn(
                          "flex h-[2.75rem] items-center gap-2.5 rounded-full pl-4 pr-2",
                          fieldError ? "neu-well-error" : "neu-well"
                        )}
                      >
                        <LockKeyhole className="size-4 shrink-0 text-primary-600/80 dark:text-sky-300" />
                        <input
                          id="password"
                          name="password"
                          type={showPw ? "text" : "password"}
                          autoComplete="current-password"
                          maxLength={128}
                          value={password}
                          onChange={(e) => {
                            setPassword(e.target.value);
                            if (fieldError) setFieldError(false);
                            if (errorMessage) setErrorMessage(null);
                          }}
                          onKeyUp={handleKeyState}
                          onKeyDown={handleKeyState}
                          placeholder="Password"
                          aria-label="Password"
                          className="w-full bg-transparent text-[0.875rem] font-medium text-ink outline-none placeholder:text-ink-soft/75 dark:text-white dark:placeholder:text-sky-100/65"
                        />
                        <button
                          type="button"
                          onClick={() => setShowPw((s) => !s)}
                          aria-label={
                            showPw ? "Hide password" : "Show password"
                          }
                          aria-pressed={showPw}
                          className="grid size-8 shrink-0 cursor-pointer place-items-center rounded-full text-primary-600/80 transition hover:text-primary-700 dark:text-sky-300/90 dark:hover:text-sky-200"
                        >
                          {showPw ? (
                            <EyeOff className="size-4" />
                          ) : (
                            <Eye className="size-4" />
                          )}
                        </button>
                      </div>
                    </div>

                    <div className="flex min-h-[1.5rem] items-center justify-center py-0.5 text-center">
                      {errorMessage ? (
                        <p
                          role="alert"
                          className="text-[0.75rem] font-semibold leading-tight text-rose-600 dark:text-rose-300"
                        >
                          {errorMessage}
                        </p>
                      ) : capsLock ? (
                        <p className="text-[0.75rem] font-semibold leading-tight text-amber-600 dark:text-amber-300">
                          Caps Lock is on.
                        </p>
                      ) : null}
                    </div>

                    <button
                      type="submit"
                      disabled={isSubmitting || isSuccess}
                      className="neu-btn flex h-[2.75rem] w-full cursor-pointer items-center justify-center gap-2 rounded-full font-heading text-[0.9375rem] font-bold tracking-[0.02em] text-primary-600 disabled:cursor-not-allowed disabled:opacity-60 dark:text-white"
                    >
                      {isSubmitting ? (
                        <>
                          <Loader2 className="size-4 animate-spin" />
                          <span>Signing in...</span>
                        </>
                      ) : (
                        <span>Login</span>
                      )}
                    </button>
                  </form>
                </div>
              </div>

              {/* Opposite surface: Flips 180deg smoothly on successful sign-in */}
              <div
                aria-live="polite"
                className="neu-circle-success absolute inset-0 flex flex-col items-center justify-center rounded-full px-10 text-center [backface-visibility:hidden] [-webkit-backface-visibility:hidden] [transform:rotateY(180deg)]"
              >
                <div className="relative grid size-[4.75rem] place-items-center">
                  <span
                    aria-hidden
                    className={cn(
                      "pointer-events-none absolute inset-0 rounded-full bg-emerald-400/25 blur-md transition-opacity duration-500",
                      isSuccess ? "opacity-100" : "opacity-0"
                    )}
                  />
                  <div
                    className={cn(
                      "neu-badge relative grid size-full place-items-center rounded-full",
                      isSuccess && "animate-[pop-in_0.45s_0.25s_both]"
                    )}
                  >
                    <Check
                      className="size-8 text-emerald-600 dark:text-emerald-400"
                      strokeWidth={3}
                    />
                  </div>
                </div>

                <h2 className="mt-5 font-heading text-[1.65rem] font-extrabold tracking-tight text-ink">
                  Welcome Back!
                </h2>
                <p className="mt-1 text-[0.95rem] font-semibold text-ink-soft">
                  Login Successful
                </p>

                <div className="mt-5 inline-flex items-center gap-2 rounded-full border border-emerald-500/25 bg-emerald-500/10 px-3.5 py-1 text-[0.75rem] font-semibold text-emerald-700 dark:border-emerald-400/30 dark:bg-emerald-400/15 dark:text-emerald-300">
                  <span className="size-2 animate-pulse rounded-full bg-emerald-500 dark:bg-emerald-400" />
                  <span>Opening dashboard...</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>

      <footer className="page relative z-10 flex items-center justify-between py-4 text-xs text-ink-soft sm:text-sm">
        <span>IMS · Durgapur Steel Plant</span>
        <span>All times are in IST</span>
      </footer>
    </div>
  );
}
