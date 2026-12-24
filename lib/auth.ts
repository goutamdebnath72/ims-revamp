// lib/auth.ts
//
// The NextAuth settings of IMS: who may sign in and what the session holds.
// Changed on 2026-11-25 to join the intranet's family of apps (the same way as ESS), after IMS moved INTO the intranet's database (schema `ims`):
//   - an EMPLOYEE signs in with the intranet's password (lib/verifyEmployee.ts); the IMS role comes from the department (the four role views) and IMS's own record is kept in step at every sign-in (lib/syncEmployee.ts);
//   - only the two vendors (`network.amc`, `biometric.amc`) are not employees: each has one shared sign-in kept in its own table (ims.vendor_accounts, hashed password) and signs in on IMS's own page only; Telecom and ETL staff are recognised by their department, and the old `telecom` / `etl` sign-ins are retired;
//   - IMS has its OWN cookie names (ims.session-token ...), because browsers do not keep cookies apart by port, and on localhost the intranet (3000), ESS (3001) and IMS (3002) would otherwise overwrite each other's session;
//   - a sign-in lasts 8 hours (one shift), in the cookie AND in the token inside it (NextAuth gives the token 30 days unless jwt.maxAge is set, which is what once made ESS refuse fresh sign-ins);
//   - the intranet's IMS button signs people in through app/api/gate/route.ts and app/enter/route.ts, which build the SAME session (lib/sessionIdentity.ts).
// Exports: authOptions, SESSION_SECONDS, SESSION_COOKIE.

import type { NextAuthOptions } from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";
import bcrypt from "bcryptjs";
import { getCurrentShift } from "@/lib/date-helpers";
import { isOutsideAccount, isRetiredLogin } from "dsp-shared/outsideAccounts";
import { callerAddress, createLoginThrottle } from "dsp-shared/loginThrottle";
import { findIntranetEmployee } from "@/lib/employeeDirectory";
import { findImsUser } from "@/lib/imsUsers";
import { findVendorAccount } from "@/lib/vendorAccounts";
import { syncEmployee } from "@/lib/syncEmployee";
import { verifyEmployee, type VerifyEmployeeDeps } from "@/lib/verifyEmployee";
import { toSessionUser, userToToken, vendorSessionUser } from "@/lib/sessionIdentity";
import { getEmployeeDirectory } from "@/lib/db";
import { createLiveRole } from "@/lib/live-role";

/** How long one sign-in lasts: 8 hours (one shift). */
export const SESSION_SECONDS = 8 * 60 * 60;

const secure = (process.env.NEXTAUTH_URL ?? "").startsWith("https://");
const prefix = secure ? "__Secure-" : "";
const cookieOptions = { httpOnly: true, sameSite: "lax" as const, path: "/", secure };

/** The session cookie's name and options. app/enter/route.ts sets this very cookie when a one-time code is redeemed, so the name lives here, in one place. */
export const SESSION_COOKIE = { name: `${prefix}ims.session-token`, options: cookieOptions };

export { findImsUser }; // app/enter/route.ts reads it from here

/** The lookups (the intranet's employee, a vendor's account), the comparison, the vendor and retired-login rules (dsp-shared) and the sign-in sync that lib/verifyEmployee.ts needs. */
export const employeeDeps: VerifyEmployeeDeps = {
  findIntranetEmployee,
  findVendorAccount,
  compare: (plain, hash) => bcrypt.compare(plain, hash),
  isOutsideAccount,
  isRetiredLogin,
  syncEmployee,
};

// WRONG PASSWORDS ARE COUNTED (dsp-shared/loginThrottle, the same rule as the intranet and ESS): a ticket or an address with too many wrong tries in 15 minutes is refused before any password work, so guessing cannot go on.
// The intranet's IMS button (app/api/gate/route.ts) has its own one-time-code limiter and is not counted here.
const throttle = createLoginThrottle();

/** The role the person holds RIGHT NOW (lib/live-role.ts): a right withdrawn in the intranet stops at once, not at the end of the 8-hour sign-in. */
const liveRole = createLiveRole(async (ticketNo) => (await getEmployeeDirectory().findImsRole?.(ticketNo)) ?? null);

export const authOptions: NextAuthOptions = {
  providers: [
    CredentialsProvider({
      name: "Credentials",
      credentials: {
        ticketNo: { label: "Ticket No.", type: "text" },
        password: { label: "Password", type: "password" },
      },

      async authorize(credentials, req) {
        if (!credentials?.ticketNo || !credentials?.password) return null;
        const { ticketNo, password } = credentials;
        // The ticket is trimmed here the same way lib/verifyEmployee.ts trims it, so a stray space cannot be a second key.
        const key = ticketNo.trim();
        const ip = callerAddress(req?.headers);
        if (throttle.blocked(key, ip)) return null;

        // ONE check for everybody (lib/verifyEmployee.ts): an employee with the intranet's password (role from the department), or one of the two vendors' shared sign-ins from their own table (ims.vendor_accounts, hashed password).
        // The old environment-password sign-ins and the retired `telecom` / `etl` sign-ins no longer exist.
        try {
          const result = await verifyEmployee({ ticketNo, password }, employeeDeps);
          if (!result.ok) {
            if (result.reason === "wrong") throttle.fail(key, ip);
            return null;
          }
          throttle.succeed(key, ip);
          return result.vendor
            ? vendorSessionUser(result.user, getCurrentShift())
            : toSessionUser(result.user, getCurrentShift());
        } catch (error) {
          console.error("[AUTH] The sign-in could not be decided:", error instanceof Error ? error.message : error);
          return null;
        }
      },
    }),
  ],
  session: { strategy: "jwt", maxAge: SESSION_SECONDS },
  // The token inside the cookie must also last exactly one sign-in (NextAuth's default for it is 30 days).
  jwt: { maxAge: SESSION_SECONDS },
  cookies: {
    sessionToken: SESSION_COOKIE,
    callbackUrl: { name: `${prefix}ims.callback-url`, options: { ...cookieOptions, httpOnly: false } },
    csrfToken: { name: `${secure ? "__Host-" : ""}ims.csrf-token`, options: cookieOptions },
  },
  callbacks: {
    async jwt({ token, user }) {
      if (user) Object.assign(token, userToToken(user as Parameters<typeof userToToken>[0]));
      // Every later read of the session (each page, each API request) takes the role from the directory again, so a withdrawn admin is a standard employee at once.
      else if (token.ticketNo) token.role = await liveRole(token.ticketNo, token.role);
      return token;
    },
    async session({ session, token }) {
      if (session.user) {
        session.user.id = token.sub ?? "";
        session.user.role = token.role ?? "";
        session.user.name = token.name ?? "";
        session.user.ticketNo = token.ticketNo ?? "";
        session.user.emailSail = token.emailSail;
        session.user.emailNic = token.emailNic;
        session.user.sailPNo = token.sailPNo;
        session.user.departmentCode = token.departmentCode;
        session.user.loginShift = token.loginShift;
        session.user.designation = token.designation;
        session.user.department = token.department;
        session.user.mobileNo = token.mobileNo;
      }
      return session;
    },
  },
  pages: { signIn: "/login" },
};
