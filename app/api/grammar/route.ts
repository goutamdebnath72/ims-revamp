// app/api/grammar/route.ts
//
// POST /api/grammar   { text }  ->  { enabled, issues }
// The grammar and spelling check of the comment boxes (lib/grammar.ts says why and what is left out). The text is passed to a LanguageTool server that DSP runs itself and is NOT kept or logged here; only the cleaned issues come back.
//   LANGUAGETOOL_URL    the server's address (for example http://10.1.2.3:8010). Not set: the check is off ({ enabled: false }) and the boxes use the browser's own spell check.
//   LANGUAGETOOL_TOKEN  optional secret. When set, it is sent as "Authorization: Bearer <token>" so that a server reachable from the Internet (the app on Vercel needs that) can refuse everybody else.
//   LANGUAGETOOL_LANG   optional, "en-GB" by default.
// Everybody who is signed in gets the same check: employees, departments, the two vendors, admins and super-admins. From this site's own pages only, from this site's own pages, and one person may ask at most 90 times in a minute.
import { NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { sameOrigin } from "dsp-shared/sameOrigin";
import { createLimiter, retryHeaders } from "dsp-shared/rateLimit";
import { authOptions } from "@/lib/auth";
import { cleanMatches, MAX_CHECK_CHARS } from "@/lib/grammar";

export const dynamic = "force-dynamic";

const limit = createLimiter({ max: 90, windowMs: 60_000 });
const none = { "Cache-Control": "private, no-store" };

export async function POST(request: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user) return NextResponse.json({ message: "Please sign in." }, { status: 401 });
  if (!sameOrigin(request.headers.get("origin"), request.headers.get("host"))) return NextResponse.json({ message: "Not allowed." }, { status: 403 });

  const base = (process.env.LANGUAGETOOL_URL ?? "").trim().replace(/\/+$/, "");
  if (!base) return NextResponse.json({ enabled: false, issues: [] }, { headers: none });

  const turn = limit.take(String(session.user.ticketNo || session.user.id || session.user.name || session.user.role));
  if (!turn.ok) return NextResponse.json({ message: "Too many checks in a short time." }, { status: 429, headers: retryHeaders(turn) });

  const body = (await request.json().catch(() => null)) as { text?: unknown } | null;
  const text = typeof body?.text === "string" ? body.text : "";
  if (!text.trim()) return NextResponse.json({ enabled: true, issues: [] }, { headers: none });
  if (text.length > MAX_CHECK_CHARS) return NextResponse.json({ message: `Only the first ${MAX_CHECK_CHARS} characters can be checked.` }, { status: 413 });

  try {
    const token = (process.env.LANGUAGETOOL_TOKEN ?? "").trim();
    const reply = await fetch(`${base}/v2/check`, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded", Accept: "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}) },
      body: new URLSearchParams({ text, language: process.env.LANGUAGETOOL_LANG || "en-GB", disabledCategories: "TYPOGRAPHY,STYLE", disabledRules: "WHITESPACE_RULE" }),
      signal: AbortSignal.timeout(5000),
      cache: "no-store",
    });
    if (!reply.ok) throw new Error(`LanguageTool answered ${reply.status}`);
    const data = (await reply.json()) as { matches?: unknown };
    return NextResponse.json({ enabled: true, issues: cleanMatches(data.matches, text) }, { headers: none });
  } catch (error) {
    // the checker being down must never get in the way of writing: say so and let the box use the browser's spell check
    console.error("Grammar check unavailable:", error instanceof Error ? error.message : error);
    return NextResponse.json({ enabled: true, unavailable: true, issues: [] }, { headers: none });
  }
}
