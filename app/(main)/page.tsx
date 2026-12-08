"use client";

import * as React from "react";
import { Loader2 } from "lucide-react";
import { useSession } from "next-auth/react";
import AdminDashboard from "@/components/AdminDashboard";
import StandardUserDashboard from "@/components/StandardUserDashboard";
import RoleDashboard from "@/components/dashboard/RoleDashboard";
import { roleDashboardKey } from "@/lib/role-dashboards";
import { USER_ROLES } from "@/lib/constants";

export default function DashboardPage() {
  const { data: session, status } = useSession();

  if (status === "loading") {
    return (
      <div className="flex h-[75dvh] items-center justify-center">
        <div className="glass flex items-center gap-3 rounded-2xl px-5 py-3.5 text-sm font-medium text-ink-soft">
          <Loader2 className="size-5 animate-spin text-primary-500" />
          Loading dashboard...
        </div>
      </div>
    );
  }

  if (status === "unauthenticated") {
    if (typeof window !== "undefined") {
      window.location.href = "/login";
    }
    return null;
  }

  const role = session?.user?.role;

  const team = roleDashboardKey(role);
  if (team) return <RoleDashboard team={team} />;

  switch (role) {
    case USER_ROLES.ADMIN:
    case USER_ROLES.SYS_ADMIN:
      return <AdminDashboard />;
    case USER_ROLES.STANDARD:
    default:
      return <StandardUserDashboard />;
  }
}
