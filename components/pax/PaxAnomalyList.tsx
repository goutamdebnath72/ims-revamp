// components/pax/PaxAnomalyList.tsx
// The differences, one card each, in an auto-fitting grid (as many columns as the width holds, 22 rem at least): a badge for the kind, the department and place, the number, how often and when it was last used, and one plain sentence about what it may mean.
// A card is ONE THING (my rule, 2026-12-22): for an admin who may change the PAX directory (`right` "yes") the WHOLE card is the button: pressing it opens the intranet's PAX editor for exactly this difference (dsp-shared/paxFix makes the question; the intranet fills the editor in from it),
// and the last line of the card only says so. For an admin whose right the HOD withdrew (or whose right cannot be checked) the card is plain information with one line that says why, and nothing can be pressed.
// `intranet` is the intranet's origin, or null when it is not configured (nothing can be pressed then); `ticketNo` is the person asking, so the intranet's sign-in window needs only the password. The decision of who may is lib/paxRights.ts.
import { ExternalLink, Trash2 } from "lucide-react";
import { intranetAskLink, paxFixQuestion } from "dsp-shared/paxFix";
import { citName } from "dsp-shared/citName";
import { cn } from "dsp-shared/cn";
import { Badge } from "@/components/ui";
import { openIntranetBy } from "@/components/pax/IntranetLink";
import { paxKey } from "@/components/pax/paxCheckState";
import { ANOMALY_KINDS, showDay, type PaxAnomaly } from "@/lib/pax-anomalies";
import type { PaxRight } from "@/lib/paxRights";

// A SOLID, RAISED CARD (the owner, 2026-12-22: the see-through "tile" did not stand out from the page, worst in light mode): the app's solid surface colour, a clear sky-blue edge and a shadow that lifts it.
const CARD = "flex flex-col gap-3 rounded-2xl border border-sky-600/40 bg-card-solid p-4 shadow-[0_0.625rem_1.5rem_-0.75rem_rgb(3_105_161/0.6),0_1px_0_rgb(255_255_255/0.7)_inset] sm:p-5 dark:border-sky-400/35 dark:shadow-[0_0.75rem_1.75rem_-0.75rem_rgb(0_0_0/0.85),0_1px_0_rgb(255_255_255/0.08)_inset]";

/** The one line at the foot of a card that cannot be pressed: why. */
const WHY_NOT: Record<Exclude<PaxRight, "yes">, string> = {
  withdrawn: "The HOD of C&IT has withdrawn your right to change PAX numbers. Please ask another admin, or the HOD, to correct it.",
  unknown: "Your right to change PAX numbers cannot be checked just now. Please try again a little later.",
};

/** A card whose number has just been saved in the directory: it fades and folds up (the time is LEAVE_MS of usePaxCheck, 350 ms), and cannot be pressed meanwhile. */
const LEAVING = "pointer-events-none origin-top scale-95 opacity-0";

/** The little bin on a card (my request, 2026-12-24): every admin and system admin may delete a card, whatever the right to change the directory. It sits BESIDE the card's link, never inside it (a button inside a link is not allowed), over the corner that the number leaves free (the header's `pr-10`). */
const BIN = "press absolute right-2 top-2 z-10 grid size-9 cursor-pointer place-items-center rounded-xl text-ink-soft transition hover:bg-red-500/10 hover:text-red-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-500 dark:hover:text-red-300 sm:right-3 sm:top-3";

export function PaxAnomalyList({ anomalies, leaving = [], intranet, ticketNo = null, right, onDelete }: { anomalies: PaxAnomaly[]; /** keys (paxKey) of the cards that are going away */ leaving?: string[]; intranet: string | null; ticketNo?: string | null; right: PaxRight; /** the bin was pressed on this card */ onDelete?: (card: PaxAnomaly) => void }) {
  return (
    <ul className="grid grid-cols-[repeat(auto-fill,minmax(22rem,1fr))] gap-4">
      {anomalies.map((a) => {
        const kind = ANOMALY_KINDS[a.kind];
        const body = (
          <>
            <div className="flex items-start justify-between gap-3 pr-10">
              <Badge tone={kind.tone}>{kind.title}</Badge>
              <span className="font-heading text-xl font-bold tabular-nums text-ink">{a.paxNo}</span>
            </div>
            <div className="min-w-0">
              <p className="break-words text-sm font-semibold text-ink">{a.location}</p>
              <p className="break-words text-xs text-ink-soft">{citName(a.departmentName) || "Department not found"}</p>
            </div>
            <p className="text-sm leading-relaxed text-ink-soft">{kind.explain(a)}</p>
            <p className="mt-auto text-xs font-medium text-ink-soft">
              Used on {a.days} {a.days === 1 ? "day" : "different days"}, last on {showDay(a.lastSeen)}
            </p>
          </>
        );
        const key = paxKey(a);
        const going = leaving.includes(key);
        const cell = cn("relative flex transition duration-[350ms] ease-out motion-reduce:transition-none", going && LEAVING);
        const bin = onDelete && (
          <button type="button" className={BIN} aria-label={`Delete the card for ${a.paxNo}`} title="Delete this card" onClick={() => onDelete(a)}>
            <Trash2 className="size-[1.125rem]" aria-hidden />
          </button>
        );
        if (right === "yes" && intranet) {
          const href = intranetAskLink(intranet, paxFixQuestion(a), ticketNo);
          return (
            <li key={key} className={cell} aria-hidden={going || undefined}>
              <a
                href={href}
                target="_blank"
                rel="noopener noreferrer"
                onClick={openIntranetBy(href)}
                className={cn(CARD, "press group w-full cursor-pointer transition duration-200 hover:-translate-y-0.5 hover:border-sky-500/70 hover:shadow-[0_1rem_2rem_-0.75rem_rgb(3_105_161/0.7)] dark:hover:border-sky-300/60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-500")}
              >
                {body}
                <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary-600 dark:text-sky-300">
                  <ExternalLink className="size-3.5 shrink-0" aria-hidden />
                  {a.kind === "new-place" ? "Press this card to add it in the PAX editor (the intranet)" : "Press this card to correct it in the PAX editor (the intranet)"}
                </p>
              </a>
              {bin}
            </li>
          );
        }
        return (
          <li key={key} className={cn(CARD, "relative transition duration-[350ms] ease-out motion-reduce:transition-none", going && LEAVING)} aria-hidden={going || undefined}>
            {body}
            {bin}
            {right !== "yes" && <p className="text-xs font-semibold leading-relaxed text-amber-700 dark:text-amber-300">{WHY_NOT[right]}</p>}
          </li>
        );
      })}
    </ul>
  );
}
