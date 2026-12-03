import { CONSOLE_BRIDGE_SCRIPT } from "@/lib/devConsoleBridge"; // development only: the browser console goes to .browser-console.log
import * as React from "react";
import { Suspense } from "react";
import type { Metadata } from "next";
import ThemeRegistry from "./ThemeRegistry";
import { AppProviders } from "./providers";
import { LoadingProvider } from "@/context/LoadingContext";
import "./globals.css";

export const metadata: Metadata = {
  title: "IMS Application",
  description: "Incident Management System - DSP",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" suppressHydrationWarning={true}>
      <head>
        {process.env.NODE_ENV !== "production" && (
          <script dangerouslySetInnerHTML={{ __html: CONSOLE_BRIDGE_SCRIPT }} />
        )}
      </head>
      <body
        style={{
          margin: 0,
          background: "#eef2f3",
          fontFamily: '"Helvetica Neue", Helvetica, Arial, sans-serif',
        }}
      >
        <ThemeRegistry>
          <Suspense fallback={<div>Loading...</div>}>
            <AppProviders>
              <LoadingProvider>{children}</LoadingProvider>
            </AppProviders>
          </Suspense>
        </ThemeRegistry>
      </body>
    </html>
  );
}
