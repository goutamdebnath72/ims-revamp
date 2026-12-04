// app/providers.tsx
"use client";

import * as React from "react";
import type { Session } from "next-auth";
import { Toaster } from "react-hot-toast";
import AuthSessionProvider from "@/components/SessionProvider";
import NotificationProvider from "@/context/NotificationContext";
import SettingsProvider from "@/context/SettingsContext";
import { LoadingProvider } from "@/context/LoadingContext";
import { LocalizationProvider } from "@mui/x-date-pickers/LocalizationProvider";
import { AdapterLuxon } from "@mui/x-date-pickers/AdapterLuxon";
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
                <LocalizationProvider dateAdapter={AdapterLuxon}>
                  {children}
                  <Toaster
                    position="top-center"
                    toastOptions={{
                      style: {
                        borderRadius: "1rem",
                        background: "var(--ess-card-solid)",
                        color: "var(--ess-ink)",
                        border: "1px solid var(--ess-line)",
                      },
                    }}
                  />
                </LocalizationProvider>
              </SearchProvider>
            </DashboardFilterProvider>
          </LoadingProvider>
        </SettingsProvider>
      </NotificationProvider>
    </AuthSessionProvider>
  );
}
