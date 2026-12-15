// instrumentation.ts
//
// Next runs register() once when a server copy starts and calls onRequestError for every error a route, page or server action throws. I use both only to feed the shared ERROR LOG (lib/error-log.ts), in production only.
// The Node-only code is imported INSIDE a positive NEXT_RUNTIME === "nodejs" block (Next's own pattern), so the bundler leaves it out of the edge copy of this file.
import type { Instrumentation } from "next";

export async function register() {
  if (process.env.NEXT_RUNTIME === "nodejs") {
    const { serverErrorLog } = await import("@/lib/error-log");
    serverErrorLog.install();
  }
}

export const onRequestError: Instrumentation.onRequestError = async (err, request, context) => {
  if (process.env.NEXT_RUNTIME === "nodejs") {
    const { serverErrorLog } = await import("@/lib/error-log");
    const { keepAlive } = await import("dsp-shared/errorLog");
    const done = serverErrorLog.onRequestError(err, request, context);
    keepAlive(done);
    await done;
  }
};
