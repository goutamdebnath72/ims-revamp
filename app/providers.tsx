// app/providers.tsx
"use client";

import * as React from "react";
import AuthSessionProvider from "@/components/SessionProvider";
import NotificationProvider from "@/context/NotificationContext";
import SettingsProvider from "@/context/SettingsContext";
import { LoadingProvider } from "@/context/LoadingContext";
import { LocalizationProvider } from "@mui/x-date-pickers/LocalizationProvider";
import { AdapterLuxon } from "@mui/x-date-pickers/AdapterLuxon";
import { DashboardFilterProvider } from "@/context/DashboardFilterContext";
import { SearchProvider } from "@/context/SearchContext";

export function AppProviders({ children }: { children: React.ReactNode }) {
  return (
    <AuthSessionProvider>
      <NotificationProvider>
        <SettingsProvider>
          <LoadingProvider>
            {" "}
            <DashboardFilterProvider>
              <SearchProvider>
                <LocalizationProvider dateAdapter={AdapterLuxon}>
                  {children}
                </LocalizationProvider>
              </SearchProvider>
            </DashboardFilterProvider>
          </LoadingProvider>
        </SettingsProvider>
      </NotificationProvider>
    </AuthSessionProvider>
  );
}
