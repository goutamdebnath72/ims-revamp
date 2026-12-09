// app/providers.tsx
"use client";

import * as React from "react";
import type { Session } from "next-auth";
import { Toaster } from "react-hot-toast";
import AuthSessionProvider from "@/components/SessionProvider";
import NotificationProvider from "@/context/NotificationContext";
import SettingsProvider from "@/context/SettingsContext";
import { LoadingProvider } from "@/context/LoadingContext";
import { DashboardFilterProvider } from "@/context/DashboardFilterContext";
import { SearchProvider } from "@/context/SearchContext";

export function AppProviders({
  children,
  session,
}: {
  children: React.ReactNode;
  session?: Session | null;
}) {
  return (
    <AuthSessionProvider session={session}>
      <NotificationProvider>
        <SettingsProvider>
          <LoadingProvider>
            <DashboardFilterProvider>
              <SearchProvider>
                {children}
                {/* the corner messages: each card is drawn by components/ui/Notice.tsx (via context/NotificationContext.tsx); this only places the stack. Bottom-right; a phone gets the card's full width. */}
                <Toaster position="bottom-right" gutter={10} containerStyle={{ inset: "1rem" }} />
              </SearchProvider>
            </DashboardFilterProvider>
          </LoadingProvider>
        </SettingsProvider>
      </NotificationProvider>
    </AuthSessionProvider>
  );
}
