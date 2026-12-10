// components/pax/PaxAnomalyList.tsx
// The differences, one tile each, in an auto-fitting grid (as many columns as the width holds, 22 rem at least): a badge for the kind, the department and place, the number, how often and when it was last used, one plain sentence about what it may mean,
// and a link that opens the intranet's PAX editor for exactly this difference (dsp-shared/paxFix makes the question; the intranet fills the editor in from it). `intranet` is the intranet's origin, or null when it is not configured (no link then); `ticketNo` is the person asking, so the intranet's sign-in window needs only the password.
import { intranetAskLink, paxFixQuestion } from "dsp-shared/paxFix";
import { Badge } from "@/components/ui";
import { IntranetLink } from "@/components/pax/IntranetLink";
import { ANOMALY_KINDS, showDay, type PaxAnomaly } from "@/lib/pax-anomalies";
import { citName } from "dsp-shared/citName";

export function PaxAnomalyList({ anomalies, intranet, ticketNo = null }: { anomalies: PaxAnomaly[]; intranet: string | null; ticketNo?: string | null }) {
  return (
    <ul className="grid grid-cols-[repeat(auto-fill,minmax(22rem,1fr))] gap-4">
      {anomalies.map((a) => {
        const kind = ANOMALY_KINDS[a.kind];
        return (
          <li key={`${a.departmentCode}|${a.location}|${a.paxNo}`} className="tile flex flex-col gap-3 rounded-2xl p-4 sm:p-5">
            <div className="flex items-start justify-between gap-3">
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
            {intranet && <IntranetLink href={intranetAskLink(intranet, paxFixQuestion(a), ticketNo)} className="self-start">{a.kind === "new-place" ? "Add it in the intranet" : "Correct it in the intranet"}</IntranetLink>}
          </li>
        );
      })}
    </ul>
  );
}
