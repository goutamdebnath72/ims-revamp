// app/api/client-errors/route.ts
//
// POST /api/client-errors   { message, stack, page }   the browser's errors, PRODUCTION ONLY: uncaught errors, console.error / console.warn, and API calls that failed (the script is dsp-shared/errorLogClient; in development it
// answers 204 and keeps nothing). The route is the one the three apps share (dsp-shared/errorLogRoute): open to a person who has not signed in, so guarded like a public form (same origin, 8 KB, 10 a minute per address) and always the same empty answer.
import { createClientErrorsHandler } from "dsp-shared/errorLogRoute";
import { reportError } from "@/lib/error-log";

export const dynamic = "force-dynamic";

export const POST = createClientErrorsHandler({ report: reportError });
