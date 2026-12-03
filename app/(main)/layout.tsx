"use client";

import * as React from "react";
import AppLayout from "@/components/AppLayout";
import AuthGuard from "@/components/AuthGuard";
import { LoadingProvider } from "@/context/LoadingContext";

export default function MainAppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <AuthGuard>
      <LoadingProvider>
        <AppLayout>{children}</AppLayout>
      </LoadingProvider>
    </AuthGuard>
  );
}
