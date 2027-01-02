// components/raise/DepartmentField.tsx
//
// THE DEPARTMENT BOX of the Raise form (what it should do is decided by lib/raise-department.ts).
//   known    -> the department's name, locked (shown as a locked box like the Location box before the ticket is verified: no focus glow, no caret, crossed-circle cursor), with a line saying where it came from (my request, 2027-01-02: it looked like a live text box though nobody can type in it);
//   waiting  -> empty and locked until the affected person's ticket is verified;
//   loading  -> locked, "Loading departments...";
//   choose   -> the old choice list, because the employee table has no department for this person.
import * as React from "react";
import { Building2 } from "lucide-react";
import { Input, Select, type SelectOption } from "@/components/ui";
import type { DepartmentPlan } from "@/lib/raise-department";
import { citName } from "dsp-shared/citName";

export function DepartmentField({ plan, value, options, error, onChange }: { plan: DepartmentPlan; value: string; options: SelectOption[]; error?: string; onChange: (id: string) => void }) {
  if (plan.kind === "choose") {
    return (
      <div>
        <Select label="Department" required placeholder="Choose department" value={value} onValueChange={onChange} options={options} error={error} />
        <p className="mt-1.5 text-[0.75rem] font-medium text-ink-soft">The directory has no department for this person, so please choose it.</p>
        {error && <p className="mt-1.5 text-[0.75rem] font-medium text-red-600 dark:text-red-400">{error}</p>}
      </div>
    );
  }
  const text = plan.kind === "known" ? citName(plan.name) : plan.kind === "loading" ? "Loading departments..." : "";
  return (
    <Input
      label="Department"
      name="department"
      required
      disabled
      value={text}
      placeholder="Appears once the ticket number is verified"
      helperText={plan.kind === "known" ? "Filled from the DSP employee directory." : undefined}
      icon={<Building2 className="size-4" />}
    />
  );
}
