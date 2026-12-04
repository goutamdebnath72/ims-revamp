"use client";

import * as React from "react";
import AppLayout from "@/components/AppLayout";
import AuthGuard from "@/components/AuthGuard";

export default function MainAppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <AuthGuard>
      <AppLayout>{children}</AppLayout>
    </AuthGuard>
  );
}
