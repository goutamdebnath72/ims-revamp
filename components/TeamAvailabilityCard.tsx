"use client";

import * as React from "react";
import { Users } from "lucide-react";
import { useSession } from "next-auth/react";
import { teamMembers } from "@/lib/team-availability";
import { USER_ROLES } from "@/lib/constants";

function BeachUmbrellaIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.85}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
      className={className}
    >
      <g transform="rotate(-45 12 12)">
        <path d="M12 1.2 V2.6" />
        <path
          d="M2.2 11 A9.8 8.4 0 0 1 21.8 11 Z"
          fill="currentColor"
          fillOpacity={0.14}
        />
        <path
          d="M12 2.6 Q8.4 6.8 8.6 11 L15.4 11 Q15.6 6.8 12 2.6 Z"
          fill="currentColor"
          fillOpacity={0.28}
        />
        <path
          d="M12 11 V21.5 A1.6 1.6 0 0 0 15.2 21.5"
          strokeWidth={2.4}
        />
      </g>
    </svg>
  );
}

// The C&IT team is the two lists of the owner (sql/postgres/13_cit_role_roster.sql): the card is for the administrators, not for whoever the intranet files under a C&IT department.
const TEAM_ROLES: readonly string[] = [USER_ROLES.ADMIN, USER_ROLES.SYS_ADMIN];

export default function TeamAvailabilityCard() {
  const { data: session } = useSession();
  const user = session?.user;

  if (!user || !TEAM_ROLES.includes(user.role)) {
    return null;
  }

  const onLeave = teamMembers.filter((member) => member.status === "On Leave");

  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center gap-3 border-b border-line pb-3">
        <span className="grid size-10 shrink-0 place-items-center rounded-2xl bg-amber-500/15 text-amber-700 ring-1 ring-amber-500/35 dark:bg-amber-400/20 dark:text-amber-300 dark:ring-amber-400/45">
          <Users className="size-5" />
        </span>
        <div>
          <h3 className="font-heading text-[1.125rem] font-bold leading-tight tracking-tight text-ink sm:text-[1.25rem]">
            Team Availability
          </h3>
          <p className="text-[0.75rem] font-semibold text-ink/80">
            Members currently on leave
          </p>
        </div>
      </div>

      {onLeave.length > 0 ? (
        <ul className="mt-3 space-y-2">
          {onLeave.map((member, index) => (
            <li
              key={index}
              className="tile flex items-center gap-3 rounded-2xl px-4 py-2.5 text-sm font-semibold text-ink dark:bg-white/[0.04]"
            >
              <span className="grid size-8 shrink-0 place-items-center rounded-xl bg-amber-500/15 text-amber-700 dark:bg-amber-400/20 dark:text-amber-300">
                <BeachUmbrellaIcon className="size-4.5" />
              </span>
              <span>{member.name}</span>
            </li>
          ))}
        </ul>
      ) : (
        <div className="flex flex-1 items-center justify-center text-sm font-medium text-ink-soft">
          Everyone is available today.
        </div>
      )}
    </div>
  );
}
