// lib/gate/gateStore.ts
//
// One-time code store (dsp-shared/gateCodes) via the database plug (lib/db/index.ts).

import { getCodeStore } from "@/lib/db";
import type { CodeStore } from "dsp-shared/gateCodes";

export function typeormCodeStore(): CodeStore {
  return getCodeStore();
}
