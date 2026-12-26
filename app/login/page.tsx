"use client";

import LoginInfoPanel from "@/components/LoginInfoPanel";
import Aurora from "@/components/ui/Aurora"; // each piece from its own file, not the components/ui barrel: the barrel carried the pickers, popovers, tabs and the grammar checker into this page (my rule, 2026-12-23)
import BrandMark from "@/components/ui/BrandMark";
import ThemeToggle from "dsp-shared/ThemeToggle";
import { NeuLoginCard } from "dsp-shared/login";
import { LoginSettleStyle, loginSettleStyle } from "dsp-shared/loginSettle";
import { useLogin } from "@/components/login/useLogin";

export default function LoginPage() {
  const login = useLogin();

  return (
    <div className="relative flex min-h-dvh flex-col">
      <Aurora />
      <LoginSettleStyle />

      <header className="page relative z-10 flex items-center justify-between py-5">
        <BrandMark title="IMS" subtitle="Incident Management System" /> {/* full form of IMS beside the emblem, top left, my request 2026-12-26 */}
        <ThemeToggle />
      </header>

      <main className="page relative z-10 flex flex-1 items-center py-4 lg:py-6">
        {login.showCard && (
          <div className="flex w-full flex-col items-center justify-between gap-8 lg:flex-row lg:items-center lg:px-4 xl:pl-14 xl:pr-16">
            <div className="order-2 flex w-full min-w-0 flex-1 max-w-[46.5rem] lg:order-1" style={loginSettleStyle()}>
              <LoginInfoPanel />
            </div>

            <NeuLoginCard
              className="order-1 lg:order-2"
              style={loginSettleStyle()}
              subtitle="IMS · Durgapur Steel Plant"
              userId={login.userId}
              onUserIdChange={login.changeUserId}
              userIdPlaceholder="User ID / Ticket No."
              userIdLabel="User ID or Ticket No."
              password={login.password}
              onPasswordChange={login.changePassword}
              status={login.cardStatus}
              error={login.errorMessage}
              shakeKey={login.tiltCount}
              onSubmit={login.handleLogin}
              success={{ title: "Welcome Back!", subtitle: "Sign-in Successful", note: "Opening dashboard..." }}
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
