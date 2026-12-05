// lib/restartPass.ts
//
// HMAC-SHA256 signed single-use 20-minute restart pass cookie helpers.
// Used strictly when a user explicitly clicks "Save & Prepare for PC Restart" inside /raise.

import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { RESTART_PASS_MINUTES } from "./raiseDraftRules";

export const RESTART_PASS_SECONDS = RESTART_PASS_MINUTES * 60;

const secure = (process.env.NEXTAUTH_URL ?? "").startsWith("https://");
const prefix = secure ? "__Secure-" : "";

export const RESTART_PASS_COOKIE = {
  name: `${prefix}ims.restart-pass`,
  options: {
    httpOnly: true,
    sameSite: "lax" as const,
    path: "/",
    secure,
    maxAge: RESTART_PASS_SECONDS,
  },
};

export interface RestartPassPayload {
  sub: string;
  jti: string;
  exp: number;
}

function getSigningSecret(): string {
  const secret = process.env.NEXTAUTH_SECRET;
  if (!secret) {
    throw new Error("NEXTAUTH_SECRET is required to sign restart passes.");
  }
  return secret;
}

export function generateRestartJti(): string {
  return randomBytes(16).toString("hex");
}

export function signRestartPass(payload: RestartPassPayload): string {
  const encoded = Buffer.from(JSON.stringify(payload), "utf8").toString("base64url");
  const sig = createHmac("sha256", getSigningSecret())
    .update(encoded)
    .digest("base64url");
  return `${encoded}.${sig}`;
}

export function verifyRestartPass(token: string | undefined | null): RestartPassPayload | null {
  if (!token || typeof token !== "string") return null;
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [encoded, sig] = parts;
  if (!encoded || !sig) return null;

  try {
    const expectedSig = createHmac("sha256", getSigningSecret())
      .update(encoded)
      .digest("base64url");
    const a = Buffer.from(sig, "utf8");
    const b = Buffer.from(expectedSig, "utf8");
    if (a.length !== b.length || !timingSafeEqual(a, b)) {
      return null;
    }

    const parsed = JSON.parse(
      Buffer.from(encoded, "base64url").toString("utf8")
    ) as Partial<RestartPassPayload>;
    if (
      typeof parsed.sub !== "string" ||
      typeof parsed.jti !== "string" ||
      typeof parsed.exp !== "number"
    ) {
      return null;
    }
    if (parsed.exp <= Date.now()) {
      return null;
    }
    return { sub: parsed.sub, jti: parsed.jti, exp: parsed.exp };
  } catch {
    return null;
  }
}
