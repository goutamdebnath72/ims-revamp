// lib/guide/guideContent.ts
// The whole IMS user guide: the six tabs in their order (my request, 2026-12-31). The window is components/guide/UserGuide.tsx; the checks of the words are lib/guide/guide.test.ts.
import type { GuideTab } from "./guideTypes";
import { START_TAB } from "./guideStart";
import { RAISE_TAB } from "./guideRaise";
import { CHECKS_TAB } from "./guideChecks";
import { FOLLOW_TAB } from "./guideFollow";
import { TEAMS_TAB } from "./guideTeams";
import { HELP_TAB } from "./guideHelp";

export const GUIDE_TABS: GuideTab[] = [START_TAB, RAISE_TAB, CHECKS_TAB, FOLLOW_TAB, TEAMS_TAB, HELP_TAB];

/** The day the words were last checked against the code. Change it whenever a sentence of the guide changes. */
export const GUIDE_UPDATED = "31 Dec 2026";
