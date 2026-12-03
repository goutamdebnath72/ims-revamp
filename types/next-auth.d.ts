// types/next-auth.d.ts
import type { DefaultSession } from "next-auth";

declare module "next-auth" {
  interface Session {
    user: {
      id: string;
      role: string;
      name: string;
      ticketNo: string;
      emailSail?: string | null;
      emailNic?: string | null;
      sailPNo?: string | null;
      departmentCode?: number | null;
      loginShift?: string;
      designation?: string | null;
      department?: string | null;
      mobileNo?: string | null;
    } & DefaultSession["user"];
  }

  interface User {
    id: string;
    role: string;
    name: string;
    ticketNo: string;
    emailSail?: string | null;
    emailNic?: string | null;
    sailPNo?: string | null;
    departmentCode?: number | null;
    loginShift?: string;
    designation?: string | null;
    department?: string | null;
    mobileNo?: string | null;
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    role?: string;
    name?: string | null;
    ticketNo?: string;
    emailSail?: string | null;
    emailNic?: string | null;
    sailPNo?: string | null;
    departmentCode?: number | null;
    loginShift?: string;
    designation?: string | null;
    department?: string | null;
    mobileNo?: string | null;
  }
}
