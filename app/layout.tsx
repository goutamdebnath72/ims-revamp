import { CONSOLE_BRIDGE_SCRIPT } from "dsp-shared/consoleBridge";
import { CLIENT_ERROR_SCRIPT } from "dsp-shared/errorLogClient"; // production only: uncaught errors, console.error / warn and failed API calls go to the shared error log
import * as React from "react";
import { Suspense } from "react";
import type { Metadata, Viewport } from "next";
import { cookies } from "next/headers";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import TruncationScroller from "dsp-shared/TruncationScroller"; // every cut-off label rotates on hover or focus, the same way in every app
import ImageGuard from "dsp-shared/ImageGuard"; // no picture or icon can be saved: right-click and drag are refused on them
import { AppProviders } from "./providers";
import { THEME_COOKIE, THEME_INIT_SCRIPT, parseTheme } from "dsp-shared/theme";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "IMS · Incident Management System", template: "%s · IMS" },
  description: "Incident Management System - Durgapur Steel Plant",
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f4f9fd" },
    { media: "(prefers-color-scheme: dark)", color: "#04111c" },
  ],
};

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [cookieStore, session] = await Promise.all([
    cookies(),
    getServerSession(authOptions),
  ]);
  const theme = parseTheme(cookieStore.get(THEME_COOKIE)?.value);

  return (
    <html lang="en" data-theme={theme ?? undefined} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
        <script dangerouslySetInnerHTML={{ __html: process.env.NODE_ENV !== "production" ? CONSOLE_BRIDGE_SCRIPT : CLIENT_ERROR_SCRIPT }} />
      </head>
      <body className="min-h-dvh font-sans antialiased" suppressHydrationWarning>
        <ImageGuard />
        <TruncationScroller />
        <Suspense fallback={<div className="p-6 text-sm text-ink-soft">Loading...</div>}>
          <AppProviders session={session}>{children}</AppProviders>
        </Suspense>
      </body>
    </html>
  );
}
