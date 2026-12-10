// lib/connectivity-services.ts
//
// THE FOUR THINGS A PC IS ASKED TO OPEN to find out whether its network works (www.dsp.com, SAP, iLink, Internet), as plain data, with no screen in it.
// They all run through the same DSP network, so what opens and what does not tells where a fault is. The "Network" self-check (components/raise/connectivity/NetworkTroubleshooter) and the "CCTV" self-check (lib/cctv-triage.ts) both read this list,
// so a service added or renamed here is added or renamed in both. The picture on each row is the screen's own business (components/raise/connectivity/ServiceChecks.tsx).

export type ServiceStatus = "" | "open" | "not_open" | "not_applicable";

export const SERVICES = [
  { id: "dsp_com", label: "www.dsp.com (Intranet)", hint: "Available on every DSP PC", optional: false, naLabel: "" },
  { id: "sap", label: "SAP", hint: "Optional software on PC", optional: true, naLabel: "Not Installed" },
  { id: "ilink", label: "iLink", hint: "Optional software on PC", optional: true, naLabel: "Not Installed" },
  { id: "internet", label: "Internet (Google / sail.in)", hint: "Only if Windows Proxy is set", optional: true, naLabel: "Proxy Not Set / N/A" },
] as const;

export type ServiceId = (typeof SERVICES)[number]["id"];
export type ServiceStatuses = Record<ServiceId, ServiceStatus>;

export const INITIAL_SERVICE_STATUS: ServiceStatuses = { dsp_com: "", sap: "", ilink: "", internet: "" };

export interface ServiceTally {
  open: ServiceId[];
  failing: ServiceId[];
  notApplicable: ServiceId[];
  allAnswered: boolean;
  hasUnansweredOptional: boolean;
}

/** What the person has answered so far, counted. */
export function tallyServices(status: ServiceStatuses): ServiceTally {
  const ids = SERVICES.map((s) => s.id);
  return {
    open: ids.filter((id) => status[id] === "open"),
    failing: ids.filter((id) => status[id] === "not_open"),
    notApplicable: ids.filter((id) => status[id] === "not_applicable"),
    allAnswered: ids.every((id) => status[id] !== ""),
    hasUnansweredOptional: SERVICES.some((s) => s.optional && status[s.id] === ""),
  };
}

export const serviceLabel = (id: ServiceId): string => SERVICES.find((s) => s.id === id)?.label ?? id;
