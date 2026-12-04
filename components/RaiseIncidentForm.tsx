"use client";

import * as React from "react";
import { useSession } from "next-auth/react";
import useSWR from "swr";
import {
  AlertCircle,
  Building2,
  CheckCircle2,
  CircleHelp,
  FileText,
  Flame,
  Layers,
  Loader2,
  LockKeyhole,
  MapPin,
  Phone,
  RotateCcw,
  Send,
  ShieldCheck,
  Sparkles,
  UserCheck,
  UserPlus,
  UserRound,
} from "lucide-react";
import InfoTooltip from "@/components/InfoTooltip";
import {
  Badge,
  Button,
  Input,
  Select,
  Textarea,
} from "@/components/ui";
import { cn } from "@/lib/cn";
import type {
  DepartmentDTO,
  IncidentTypeDTO,
  UserSummaryDTO,
} from "@/lib/types";

const priorities = [
  {
    value: "Low",
    label: "Low",
    hint: "Minor inconvenience",
    dot: "bg-sky-500 shadow-[0_0_0.5rem_rgb(14_165_233/0.7)] dark:bg-sky-400",
    active:
      "border-sky-500/50 bg-sky-500/15 text-sky-900 ring-1 ring-sky-500/30 dark:border-sky-400/55 dark:bg-sky-400/20 dark:text-sky-100",
  },
  {
    value: "Medium",
    label: "Medium",
    hint: "Standard workflow impact",
    dot: "bg-amber-500 shadow-[0_0_0.5rem_rgb(245_158_11/0.7)] dark:bg-amber-400",
    active:
      "border-amber-500/50 bg-amber-500/15 text-amber-900 ring-1 ring-amber-500/30 dark:border-amber-400/55 dark:bg-amber-400/20 dark:text-amber-100",
  },
  {
    value: "High",
    label: "High",
    hint: "Urgent operational blocker",
    dot: "bg-rose-500 shadow-[0_0_0.5rem_rgb(244_63_94/0.7)] dark:bg-rose-400",
    active:
      "border-rose-500/50 bg-rose-500/15 text-rose-900 ring-1 ring-rose-500/30 dark:border-rose-400/55 dark:bg-rose-400/20 dark:text-rose-100",
  },
] as const;

const fetcher = (url: string) => fetch(url).then((res) => res.json());

export interface RaiseIncidentFormData {
  incidentType: string;
  affectedTicketNo: string;
  priority: string;
  department: string;
  location: string;
  contactNumber: string;
  jobTitle: string;
  description: string;
}

export interface RaiseIncidentPayload extends RaiseIncidentFormData {
  affectedUserId?: string;
  sapUserMode?: string;
  sapMultiUserId?: string;
  sapMultiLockStatus?: string;
  sapMultiAction?: string;
}

export interface RaiseIncidentFormProps {
  onSubmit: (payload: RaiseIncidentPayload) => void;
  isSubmitting: boolean;
}

const initialFormState: RaiseIncidentFormData = {
  incidentType: "",
  affectedTicketNo: "",
  priority: "Medium",
  department: "",
  location: "",
  contactNumber: "",
  jobTitle: "",
  description: "",
};

const panelGlassClass =
  "relative overflow-hidden rounded-[1.75rem] border border-sky-500/20 bg-gradient-to-br from-sky-50/90 via-white/90 to-white/95 p-5 shadow-[0_1px_0_rgb(255_255_255/0.85)_inset,0_1.1rem_2.5rem_-1rem_rgb(3_105_161/0.18)] backdrop-blur-xl sm:p-6 dark:border-sky-400/22 dark:from-sky-950/65 dark:via-[#0d2236]/92 dark:to-[#071522]/95 dark:shadow-[0_1px_0_rgb(255_255_255/0.1)_inset,0_1.35rem_3rem_-1rem_rgb(0_0_0/0.72)]";

// Standard DSP executive CUG numbers start with 943479, plus two executive exceptions.
const EXECUTIVE_CUG_REGEX = /^(?:943479\d{4}|9434778966|9434776105)$/;
const DEPT_PAX_REGEX = /^\d{5}$/;
const SAIL_PNO_PATTERN = /^[A-Za-z]\d{6}$/;

interface FieldValidationContext {
  isExecutive: boolean;
  userTicketNo?: string;
  userSailPNo?: string | null;
  foundUser: UserSummaryDTO | null;
  sapUserMode?: "" | "single" | "multi";
}

function validateRaiseField(
  name: string,
  value: string,
  ctx: FieldValidationContext
): string {
  switch (name) {
    case "contactNumber":
      if (!value) return "Required.";
      if (ctx.isExecutive) {
        return EXECUTIVE_CUG_REGEX.test(value)
          ? ""
          : "Enter a valid 10-digit executive CUG mobile number.";
      }
      return DEPT_PAX_REGEX.test(value) || EXECUTIVE_CUG_REGEX.test(value)
        ? ""
        : "Enter a valid 5-digit Dept PAX No. or 10-digit executive CUG No.";
    case "affectedTicketNo":
      if (!value) return "Required.";
      if (value === ctx.userTicketNo) {
        return "You cannot raise an ESS password reset request for yourself.";
      }
      if (!/^\d{6}$/.test(value)) {
        return "Enter a valid 6-digit Ticket No.";
      }
      return "";
    case "affectedTicketNoInput":
      if (!value) return "Required.";
      if (!ctx.foundUser) return "A valid 6-digit employee must be found.";
      return "";
    case "jobTitle":
      if (!value) return "Required.";
      if (value.length > 25) return "Job Title cannot exceed 25 characters.";
      return "";
    case "incidentType":
      if (!value) return "Required.";
      if (
        value.toLowerCase().includes("sap password") &&
        ctx.sapUserMode === "single" &&
        !ctx.userSailPNo
      ) {
        return "You must have a SAIL P/No in your profile for a Single User SAP account.";
      }
      return "";
    case "sapMultiUserId":
      if (!value) return "Please enter your Multi-User SAP ID.";
      if (
        SAIL_PNO_PATTERN.test(value) ||
        (ctx.userSailPNo &&
          value.toLowerCase() === ctx.userSailPNo.trim().toLowerCase())
      ) {
        return "Multi-User SAP ID cannot match a SAIL Personal Number.";
      }
      return "";
    case "location":
    case "description":
    case "department":
      return value ? "" : "Required.";
    default:
      return "";
  }
}

export default function RaiseIncidentForm({
  onSubmit,
  isSubmitting,
}: RaiseIncidentFormProps) {
  const { data: session } = useSession();
  const user = session?.user;
  const isExecutive = Boolean(user?.ticketNo?.startsWith("4"));
  const isAdmin = user?.role === "admin" || user?.role === "sys_admin";

  const [raiseFor, setRaiseFor] = React.useState<"self" | "other">("self");
  const [affectedTicketNoInput, setAffectedTicketNoInput] = React.useState("");
  const [foundUser, setFoundUser] = React.useState<UserSummaryDTO | null>(null);
  const [lookupError, setLookupError] = React.useState("");
  const [isLookingUp, setIsLookingUp] = React.useState(false);

  const [formData, setFormData] =
    React.useState<RaiseIncidentFormData>(initialFormState);
  const [sapUserMode, setSapUserMode] = React.useState<"" | "single" | "multi">(
    ""
  );
  const [sapMultiUserId, setSapMultiUserId] = React.useState("");
  const [isCheckingSapId, setIsCheckingSapId] = React.useState(false);
  const [sapIdBlockedByDirectory, setSapIdBlockedByDirectory] =
    React.useState(false);
  const [sapIdVerifiedSafe, setSapIdVerifiedSafe] = React.useState(false);
  const [sapMultiLockStatus, setSapMultiLockStatus] = React.useState<
    "" | "locked" | "not_locked"
  >("");
  const [sapMultiAction, setSapMultiAction] = React.useState<
    "" | "unlock_only" | "reset_and_unlock"
  >("");
  const [sapSingleConfirmed, setSapSingleConfirmed] = React.useState(false);
  const [errors, setErrors] = React.useState<Record<string, string>>({});

  const { data: incidentTypesData, isLoading: isLoadingTypes } = useSWR<
    IncidentTypeDTO[]
  >("/api/incident-types", fetcher);
  const { data: departmentsData, isLoading: isLoadingDepts } = useSWR<
    DepartmentDTO[]
  >("/api/departments", fetcher);

  const isSapIncidentType = formData.incidentType
    ?.toLowerCase()
    .includes("sap password");
  const isEssPasswordType =
    formData.incidentType?.toLowerCase() === "ess password";

  // Lookup target employee when admin selects "For Another User"
  React.useEffect(() => {
    if (!isAdmin || raiseFor !== "other") {
      setFoundUser(null);
      setLookupError("");
      setIsLookingUp(false);
      return;
    }

    const trimmed = affectedTicketNoInput.trim();
    if (!/^\d{6}$/.test(trimmed)) {
      setFoundUser(null);
      setLookupError(
        trimmed.length > 0 && trimmed.length < 6
          ? ""
          : trimmed.length >= 6
            ? "Please enter a valid 6-digit ticket number."
            : ""
      );
      return;
    }

    let cancelled = false;
    setIsLookingUp(true);
    setLookupError("");

    fetch(`/api/users/${encodeURIComponent(trimmed)}`)
      .then(async (res) => {
        if (!res.ok) {
          throw new Error("Employee not found in Intranet/IMS directory.");
        }
        return (await res.json()) as UserSummaryDTO;
      })
      .then((userData) => {
        if (!cancelled) {
          setFoundUser(userData);
          setLookupError("");
        }
      })
      .catch((err: Error) => {
        if (!cancelled) {
          setFoundUser(null);
          setLookupError(err.message || "Employee not found.");
        }
      })
      .finally(() => {
        if (!cancelled) setIsLookingUp(false);
      });

    return () => {
      cancelled = true;
    };
  }, [affectedTicketNoInput, isAdmin, raiseFor]);

  // Ensure arbitrary Multi-User SAP ID never matches any SAIL Personal Number
  React.useEffect(() => {
    if (!isSapIncidentType || sapUserMode !== "multi") {
      setIsCheckingSapId(false);
      setSapIdBlockedByDirectory(false);
      setSapIdVerifiedSafe(false);
      return;
    }

    const trimmed = sapMultiUserId.trim();
    if (!trimmed) {
      setIsCheckingSapId(false);
      setSapIdBlockedByDirectory(false);
      setSapIdVerifiedSafe(false);
      return;
    }

    if (
      SAIL_PNO_PATTERN.test(trimmed) ||
      (user?.sailPNo &&
        trimmed.toLowerCase() === user.sailPNo.trim().toLowerCase())
    ) {
      setIsCheckingSapId(false);
      setSapIdBlockedByDirectory(true);
      setSapIdVerifiedSafe(false);
      setErrors((prev) => ({
        ...prev,
        sapMultiUserId:
          "Multi-User SAP ID cannot match a SAIL Personal Number.",
      }));
      return;
    }

    let cancelled = false;
    setIsCheckingSapId(true);
    setSapIdBlockedByDirectory(false);
    setSapIdVerifiedSafe(false);

    const timer = window.setTimeout(() => {
      fetch(`/api/users/check-sap-id?sapId=${encodeURIComponent(trimmed)}`)
        .then((res) => (res.ok ? res.json() : { isSailPNo: false }))
        .then((data: { isSailPNo?: boolean }) => {
          if (cancelled) return;
          if (data.isSailPNo) {
            setSapIdBlockedByDirectory(true);
            setSapIdVerifiedSafe(false);
            setErrors((prev) => ({
              ...prev,
              sapMultiUserId:
                "This ID matches an employee's SAIL Personal Number and cannot be used here.",
            }));
          } else {
            setSapIdBlockedByDirectory(false);
            setSapIdVerifiedSafe(true);
            setErrors((prev) => ({ ...prev, sapMultiUserId: "" }));
          }
        })
        .catch(() => {
          if (!cancelled) {
            setSapIdBlockedByDirectory(false);
            setSapIdVerifiedSafe(false);
          }
        })
        .finally(() => {
          if (!cancelled) setIsCheckingSapId(false);
        });
    }, 300);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [isSapIncidentType, sapUserMode, sapMultiUserId, user?.sailPNo]);

  const validationCtx = React.useMemo<FieldValidationContext>(
    () => ({
      isExecutive,
      userTicketNo: user?.ticketNo,
      userSailPNo: user?.sailPNo,
      foundUser,
      sapUserMode,
    }),
    [isExecutive, user?.ticketNo, user?.sailPNo, foundUser, sapUserMode]
  );

  const handleFieldChange = (
    name: keyof RaiseIncidentFormData,
    rawValue: string
  ) => {
    const processedValue =
      name !== "description" && name !== "jobTitle"
        ? rawValue.trimStart()
        : rawValue;

    setFormData((prev) => ({ ...prev, [name]: processedValue }));

    if (name === "incidentType") {
      const nextIsSap = rawValue.toLowerCase().includes("sap password");
      if (nextIsSap && sapUserMode !== "multi" && raiseFor === "other") {
        setRaiseFor("self");
      }
      if (!nextIsSap) {
        setSapUserMode("");
        setSapMultiUserId("");
        setSapMultiLockStatus("");
        setSapMultiAction("");
        setSapSingleConfirmed(false);
        setErrors((prev) => ({
          ...prev,
          sapMultiUserId: "",
          sapMultiLockStatus: "",
          sapMultiAction: "",
          sapSingleConfirmed: "",
          sapUserMode: "",
        }));
      }
      const typeErr = validateRaiseField("incidentType", rawValue, {
        ...validationCtx,
        sapUserMode: nextIsSap ? sapUserMode : "",
      });
      setErrors((prev) => ({ ...prev, incidentType: typeErr }));
      return;
    }

    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: "" }));
    }
  };

  const handleBlur = (name: string, value: string) => {
    if (name === "sapMultiUserId" && sapIdBlockedByDirectory) {
      return;
    }
    const err = validateRaiseField(name, value.trim(), validationCtx);
    setErrors((prev) => ({ ...prev, [name]: err }));
  };

  const handleReset = () => {
    setFormData(initialFormState);
    setRaiseFor("self");
    setSapUserMode("");
    setSapMultiUserId("");
    setIsCheckingSapId(false);
    setSapIdBlockedByDirectory(false);
    setSapIdVerifiedSafe(false);
    setSapMultiLockStatus("");
    setSapMultiAction("");
    setSapSingleConfirmed(false);
    setAffectedTicketNoInput("");
    setFoundUser(null);
    setLookupError("");
    setErrors({});
  };

  const isSapCard1Ready =
    !isSapIncidentType ||
    (sapUserMode === "single" &&
      Boolean(user?.sailPNo) &&
      sapSingleConfirmed) ||
    (sapUserMode === "multi" &&
      Boolean(sapMultiUserId.trim()) &&
      !validateRaiseField(
        "sapMultiUserId",
        sapMultiUserId.trim(),
        validationCtx
      ) &&
      !isCheckingSapId &&
      !sapIdBlockedByDirectory &&
      sapIdVerifiedSafe &&
      sapMultiLockStatus === "locked" &&
      (sapMultiAction === "unlock_only" ||
        sapMultiAction === "reset_and_unlock"));

  const isCard1Valid = Boolean(
    (!isAdmin ||
      raiseFor !== "other" ||
      (Boolean(foundUser) && !isLookingUp && !lookupError)) &&
      formData.incidentType.trim() &&
      !validateRaiseField(
        "incidentType",
        formData.incidentType.trim(),
        validationCtx
      ) &&
      (!isEssPasswordType ||
        (Boolean(formData.affectedTicketNo.trim()) &&
          !validateRaiseField(
            "affectedTicketNo",
            formData.affectedTicketNo.trim(),
            validationCtx
          ))) &&
      isSapCard1Ready &&
      formData.priority.trim() &&
      formData.department.trim() &&
      formData.location.trim()
  );

  const isCard2Unlocked = isCard1Valid;

  const isCard2Valid = Boolean(
    isCard2Unlocked &&
      formData.jobTitle.trim() &&
      formData.jobTitle.trim().length <= 25 &&
      formData.description.trim()
  );

  const isCard3Unlocked = isCard2Valid;

  const isCard3Valid = Boolean(
    isCard3Unlocked &&
      formData.contactNumber.trim() &&
      !validateRaiseField(
        "contactNumber",
        formData.contactNumber.trim(),
        validationCtx
      )
  );

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const newErrors: Record<string, string> = {};
    const trimmed: RaiseIncidentFormData = {
      incidentType: formData.incidentType.trim(),
      affectedTicketNo: formData.affectedTicketNo.trim(),
      priority: formData.priority.trim(),
      department: formData.department.trim(),
      location: formData.location.trim(),
      contactNumber: formData.contactNumber.trim(),
      jobTitle: formData.jobTitle.trim(),
      description: formData.description.trim(),
    };

    const card1Keys: Array<keyof RaiseIncidentFormData> = [
      "incidentType",
      "priority",
      "department",
      "location",
    ];
    if (trimmed.incidentType?.toLowerCase() === "ess password") {
      card1Keys.push("affectedTicketNo");
    }

    card1Keys.forEach((key) => {
      const error = validateRaiseField(key, trimmed[key], validationCtx);
      if (error) newErrors[key] = error;
    });

    if (isSapIncidentType && !sapUserMode) {
      newErrors.sapUserMode =
        "Please select Single User (SAIL P/No) or Multi User (Shared ID).";
    }

    if (isSapIncidentType && sapUserMode === "single" && !sapSingleConfirmed) {
      newErrors.sapSingleConfirmed =
        "Please confirm the Single User SAP security policy before submitting.";
    }

    if (isSapIncidentType && sapUserMode === "multi") {
      const sapIdErr = validateRaiseField(
        "sapMultiUserId",
        sapMultiUserId.trim(),
        validationCtx
      );
      if (sapIdErr) {
        newErrors.sapMultiUserId = sapIdErr;
      } else if (isCheckingSapId) {
        newErrors.sapMultiUserId =
          "Verifying SAP ID against SAIL directory, please wait...";
      } else if (sapIdBlockedByDirectory) {
        newErrors.sapMultiUserId =
          "This ID matches an employee's SAIL Personal Number and cannot be used here.";
      }
      if (sapMultiLockStatus !== "locked") {
        newErrors.sapMultiLockStatus =
          "The SAP ID must show locked (in red) on the SAP login screen before submitting.";
      }
      if (
        sapMultiLockStatus === "locked" &&
        sapMultiAction !== "unlock_only" &&
        sapMultiAction !== "reset_and_unlock"
      ) {
        newErrors.sapMultiAction =
          "Please select whether the admin should only unlock the ID or reset password and unlock.";
      }
    }

    if (isAdmin && raiseFor === "other") {
      const affectedErr = validateRaiseField(
        "affectedTicketNoInput",
        affectedTicketNoInput.trim(),
        validationCtx
      );
      if (affectedErr) newErrors.affectedTicketNoInput = affectedErr;
    }

    if (!isCard2Unlocked || Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }

    const jobTitleErr = validateRaiseField(
      "jobTitle",
      trimmed.jobTitle,
      validationCtx
    );
    if (jobTitleErr) newErrors.jobTitle = jobTitleErr;
    const descErr = validateRaiseField(
      "description",
      trimmed.description,
      validationCtx
    );
    if (descErr) newErrors.description = descErr;

    if (!isCard3Unlocked || Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }

    const contactErr = validateRaiseField(
      "contactNumber",
      trimmed.contactNumber,
      validationCtx
    );
    if (contactErr) newErrors.contactNumber = contactErr;

    setErrors(newErrors);
    if (Object.keys(newErrors).length === 0) {
      const payload: RaiseIncidentPayload = { ...trimmed };
      if (isSapIncidentType && sapUserMode) {
        payload.sapUserMode = sapUserMode;
        if (sapUserMode === "multi") {
          payload.sapMultiUserId = sapMultiUserId.trim();
          payload.sapMultiLockStatus = sapMultiLockStatus;
          payload.sapMultiAction = sapMultiAction;
        }
        const multiActionLabel =
          sapMultiAction === "unlock_only"
            ? "Just unlock the ID (user will use existing password)"
            : "Reset password & unlock the ID (user unsure of current password)";
        const sapDetails =
          sapUserMode === "single"
            ? `Single User (SAIL P/No: ${user?.sailPNo ?? "from profile"})`
            : `Multi User (SAP Login ID: ${sapMultiUserId.trim()} | SAP Screen Status: Locked in Red | Requested Action: ${multiActionLabel})`;
        payload.description = `${trimmed.description}\n\nSAP Account Type: ${sapDetails}`;
      }
      if (isAdmin && raiseFor === "other" && foundUser) {
        payload.affectedUserId = foundUser.id;
      }
      onSubmit(payload);
    }
  };

  const selectedDeptName = React.useMemo(() => {
    if (!formData.department || !departmentsData) return "";
    return (
      departmentsData.find((d) => d.id === formData.department)?.name ?? ""
    );
  }, [departmentsData, formData.department]);

  const checklistItems = React.useMemo(() => {
    const items = [
      {
        label: "Incident Type",
        done:
          Boolean(formData.incidentType) &&
          !validateRaiseField("incidentType", formData.incidentType, validationCtx),
      },
      {
        label: "Department & Location",
        done: Boolean(formData.department && formData.location.trim()),
      },
      {
        label: validationCtx.isExecutive
          ? "Contact Number (CUG)"
          : "Contact Number (PAX / CUG)",
        done:
          Boolean(formData.contactNumber.trim()) &&
          !validateRaiseField(
            "contactNumber",
            formData.contactNumber.trim(),
            validationCtx
          ),
      },
      {
        label: "Job Title",
        done:
          Boolean(formData.jobTitle.trim()) &&
          formData.jobTitle.trim().length <= 25,
      },
      {
        label: "Detailed Description",
        done: Boolean(formData.description.trim()),
      },
    ];
    if (isEssPasswordType) {
      items.splice(1, 0, {
        label: "Target Ticket No.",
        done:
          Boolean(formData.affectedTicketNo.trim()) &&
          !validateRaiseField(
            "affectedTicketNo",
            formData.affectedTicketNo.trim(),
            validationCtx
          ),
      });
    }
    if (isSapIncidentType) {
      items.splice(1, 0, {
        label:
          sapUserMode === "single"
            ? "Security Confirmation"
            : sapUserMode === "multi"
              ? "Multi-User ID & Lock Rules"
              : "SAP Account Type",
        done:
          sapUserMode === "single"
            ? sapSingleConfirmed
            : sapUserMode === "multi"
              ? Boolean(sapMultiUserId.trim()) &&
                !validateRaiseField(
                  "sapMultiUserId",
                  sapMultiUserId.trim(),
                  validationCtx
                ) &&
                !isCheckingSapId &&
                !sapIdBlockedByDirectory &&
                sapIdVerifiedSafe &&
                sapMultiLockStatus === "locked" &&
                (sapMultiAction === "unlock_only" ||
                  sapMultiAction === "reset_and_unlock")
              : false,
      });
    }
    if (isAdmin && raiseFor === "other") {
      items.unshift({
        label: "Affected Employee",
        done: Boolean(foundUser),
      });
    }
    return items;
  }, [
    formData,
    validationCtx,
    isEssPasswordType,
    isSapIncidentType,
    sapUserMode,
    sapSingleConfirmed,
    sapMultiUserId,
    isCheckingSapId,
    sapIdBlockedByDirectory,
    sapIdVerifiedSafe,
    sapMultiLockStatus,
    sapMultiAction,
    isAdmin,
    raiseFor,
    foundUser,
  ]);

  const completedCount = checklistItems.filter((i) => i.done).length;
  const progressPct = Math.round(
    (completedCount / Math.max(1, checklistItems.length)) * 100
  );

  const incidentTypeOptions = React.useMemo(
    () =>
      (incidentTypesData ?? []).map((type) => ({
        value: type.name,
        label: type.name,
      })),
    [incidentTypesData]
  );

  const departmentOptions = React.useMemo(
    () =>
      (departmentsData ?? []).map((dept) => ({
        value: dept.id,
        label: dept.name,
      })),
    [departmentsData]
  );

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12"
    >
      {/* Left 8-col Guided Composer */}
      <div className="space-y-5 lg:col-span-8">
        {/* Card 1: Classification & Routing */}
        <section className={panelGlassClass}>
          <span
            aria-hidden
            className="pointer-events-none absolute inset-x-8 -top-px h-px bg-gradient-to-r from-transparent via-sky-400/75 to-transparent"
          />
          <span
            aria-hidden
            className="pointer-events-none absolute -right-12 -top-12 size-40 rounded-full bg-sky-400 opacity-15 blur-3xl dark:opacity-25"
          />

          <div className="relative flex flex-wrap items-center justify-between gap-4 border-b border-sky-500/15 pb-4 dark:border-sky-400/15">
            <div className="flex items-center gap-3">
              <span className="grid size-10 shrink-0 place-items-center rounded-2xl bg-sky-500/15 text-sky-700 ring-1 ring-sky-500/35 dark:bg-sky-400/20 dark:text-sky-300 dark:ring-sky-400/45">
                <Layers className="size-5" />
              </span>
              <div>
                <h2 className="bg-gradient-to-r from-sky-700 via-blue-600 to-cyan-600 bg-clip-text font-heading text-[1.1875rem] font-extrabold leading-tight tracking-[-0.015em] text-transparent dark:from-sky-300 dark:via-cyan-200 dark:to-blue-300">
                  1 · Incident &amp; Location
                </h2>
                <p className="mt-0.5 text-[0.75rem] font-medium text-ink-soft">
                  Incident type, priority, department, and location
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <Badge tone={isCard1Valid ? "success" : "info"}>
                {isCard1Valid ? "Complete" : "Step 1 Active"}
              </Badge>
              {isAdmin && (
                <div
                  role="group"
                  aria-label="Raise incident scope"
                  className="inline-grid grid-cols-2 rounded-full border border-sky-500/20 bg-white/75 p-1 dark:border-sky-400/20 dark:bg-white/[0.04]"
                >
                  <button
                    type="button"
                    onClick={() => setRaiseFor("self")}
                    className={cn(
                      "inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3 py-1.5 text-[0.75rem] font-bold transition",
                      raiseFor === "self"
                        ? "bg-gradient-to-r from-primary-500 to-primary-700 text-white shadow-sm"
                        : "text-ink-soft hover:text-ink"
                    )}
                  >
                    <UserCheck className="size-3.5" />
                    For Myself
                  </button>
                  <button
                    type="button"
                    disabled={Boolean(
                      isSapIncidentType && sapUserMode !== "multi"
                    )}
                    onClick={() => setRaiseFor("other")}
                    className={cn(
                      "inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3 py-1.5 text-[0.75rem] font-bold transition disabled:cursor-not-allowed disabled:opacity-45",
                      raiseFor === "other"
                        ? "bg-gradient-to-r from-primary-500 to-primary-700 text-white shadow-sm"
                        : "text-ink-soft hover:text-ink"
                    )}
                  >
                    <UserPlus className="size-3.5" />
                    Another User
                  </button>
                </div>
              )}
            </div>
          </div>

          <div className="relative mt-5 space-y-5">
            {isAdmin && raiseFor === "other" && (
              <div className="rounded-2xl border border-primary-500/25 bg-primary-500/5 p-4 dark:border-sky-400/25 dark:bg-sky-950/35">
                <Input
                  label="Affected Employee's 6-Digit Ticket No."
                  name="affectedTicketNoInput"
                  required
                  maxLength={6}
                  placeholder="Enter 6-digit ticket number"
                  value={affectedTicketNoInput}
                  onChange={(e) =>
                    setAffectedTicketNoInput(e.target.value.trim())
                  }
                  onBlur={() =>
                    handleBlur("affectedTicketNoInput", affectedTicketNoInput)
                  }
                  error={errors.affectedTicketNoInput || lookupError}
                  helperText={
                    foundUser
                      ? `Verified employee: ${foundUser.name}`
                      : "We will verify this ticket against the DSP employee directory."
                  }
                  icon={<UserRound className="size-4" />}
                  endAdornment={
                    isLookingUp ? (
                      <Loader2 className="size-4 animate-spin text-primary-500" />
                    ) : foundUser ? (
                      <CheckCircle2 className="size-4 text-emerald-500" />
                    ) : null
                  }
                />
              </div>
            )}

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div>
                <Select
                  label="Incident Type"
                  required
                  disabled={isLoadingTypes}
                  placeholder={
                    isLoadingTypes ? "Loading types..." : "Choose incident type"
                  }
                  value={formData.incidentType}
                  onValueChange={(val) =>
                    handleFieldChange("incidentType", val)
                  }
                  options={incidentTypeOptions}
                  error={errors.incidentType}
                />
                {errors.incidentType && (
                  <p className="mt-1.5 text-[0.75rem] font-medium text-red-600 dark:text-red-400">
                    {errors.incidentType}
                  </p>
                )}
              </div>

              <div>
                <span className="mb-1.5 flex items-center gap-1.5 text-sm font-semibold text-ink">
                  <Flame className="size-4 text-amber-500 dark:text-amber-400" />
                  Priority <span className="text-red-500">*</span>
                </span>
                <div
                  role="radiogroup"
                  aria-label="Priority"
                  className="grid grid-cols-3 gap-2"
                >
                  {priorities.map((p) => {
                    const selected = formData.priority === p.value;
                    return (
                      <button
                        key={p.value}
                        type="button"
                        role="radio"
                        aria-checked={selected}
                        onClick={() => handleFieldChange("priority", p.value)}
                        title={p.hint}
                        className={cn(
                          "press flex h-12 cursor-pointer items-center justify-center gap-2 rounded-2xl border px-3 text-[0.875rem] font-bold transition",
                          selected
                            ? p.active
                            : "border-line bg-field text-ink-soft hover:border-primary-500/35 hover:text-ink"
                        )}
                      >
                        <span
                          className={cn("size-2 shrink-0 rounded-full", p.dot)}
                        />
                        <span>{p.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {isSapIncidentType && (
              <div className="space-y-3.5">
                <div className="rounded-2xl border border-sky-500/25 bg-sky-500/[0.06] p-4 dark:border-sky-400/25 dark:bg-sky-950/35">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="text-[0.875rem] font-semibold text-ink">
                        SAP User Account Type
                      </p>
                      <p className="text-[0.75rem] text-ink-soft">
                        Specify whether your SAP login uses your SAIL Personal
                        Number or a shared departmental Multi-User ID.
                      </p>
                    </div>
                    <Badge
                      tone={
                        sapUserMode === "multi"
                          ? "warning"
                          : sapUserMode === "single"
                            ? "info"
                            : "warning"
                      }
                    >
                      {sapUserMode === "multi"
                        ? "Multi-User ID Required"
                        : sapUserMode === "single"
                          ? "Confirmation Required"
                          : "Selection Required"}
                    </Badge>
                  </div>

                  <div
                    role="radiogroup"
                    aria-label="SAP User Account Type"
                    className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2"
                  >
                    <label
                      className={cn(
                        "press flex cursor-pointer items-center gap-3 rounded-2xl border px-4 py-3 transition",
                        sapUserMode === "single"
                          ? "border-primary-500/55 bg-primary-500/12 text-ink ring-1 ring-primary-500/30 dark:border-sky-400/60 dark:bg-sky-400/15"
                          : "border-line bg-white/70 text-ink-soft hover:border-primary-500/35 hover:text-ink dark:bg-white/[0.04]"
                      )}
                    >
                      <input
                        type="radio"
                        name="sapUserMode"
                        value="single"
                        checked={sapUserMode === "single"}
                        onChange={() => {
                          setSapUserMode("single");
                          setSapMultiUserId("");
                          setSapMultiLockStatus("");
                          setSapMultiAction("");
                          if (raiseFor === "other") setRaiseFor("self");
                          setErrors((prev) => ({
                            ...prev,
                            sapMultiUserId: "",
                            sapMultiLockStatus: "",
                            sapMultiAction: "",
                            sapUserMode: "",
                            incidentType: validateRaiseField(
                              "incidentType",
                              formData.incidentType,
                              { ...validationCtx, sapUserMode: "single" }
                            ),
                          }));
                        }}
                        className="sr-only"
                      />
                      <span
                        aria-hidden
                        className={cn(
                          "grid size-4.5 shrink-0 place-items-center rounded-full border-2 transition",
                          sapUserMode === "single"
                            ? "border-primary-600 dark:border-sky-400"
                            : "border-ink-soft/45"
                        )}
                      >
                        {sapUserMode === "single" && (
                          <span className="size-2 rounded-full bg-primary-600 dark:bg-sky-400" />
                        )}
                      </span>
                      <span className="min-w-0">
                        <span className="block text-[0.875rem] font-bold text-ink">
                          Single User (ID - SAIL P/No)
                        </span>
                        <span className="block text-[0.75rem] leading-snug text-ink-soft">
                          {user?.sailPNo
                            ? `Personal SAP account using your SAIL Personal No. (${user.sailPNo})`
                            : "Personal SAP account using your SAIL Personal Number"}
                        </span>
                      </span>
                    </label>

                    <label
                      className={cn(
                        "press flex cursor-pointer items-center gap-3 rounded-2xl border px-4 py-3 transition",
                        sapUserMode === "multi"
                          ? "border-primary-500/55 bg-primary-500/12 text-ink ring-1 ring-primary-500/30 dark:border-sky-400/60 dark:bg-sky-400/15"
                          : "border-line bg-white/70 text-ink-soft hover:border-primary-500/35 hover:text-ink dark:bg-white/[0.04]"
                      )}
                    >
                      <input
                        type="radio"
                        name="sapUserMode"
                        value="multi"
                        checked={sapUserMode === "multi"}
                        onChange={() => {
                          setSapUserMode("multi");
                          setSapSingleConfirmed(false);
                          setErrors((prev) => ({
                            ...prev,
                            sapSingleConfirmed: "",
                            sapUserMode: "",
                            incidentType: "",
                          }));
                        }}
                        className="sr-only"
                      />
                      <span
                        aria-hidden
                        className={cn(
                          "grid size-4.5 shrink-0 place-items-center rounded-full border-2 transition",
                          sapUserMode === "multi"
                            ? "border-primary-600 dark:border-sky-400"
                            : "border-ink-soft/45"
                        )}
                      >
                        {sapUserMode === "multi" && (
                          <span className="size-2 rounded-full bg-primary-600 dark:bg-sky-400" />
                        )}
                      </span>
                      <span className="min-w-0">
                        <span className="block text-[0.875rem] font-bold text-ink">
                          Multi User (ID - Shared ID)
                        </span>
                        <span className="block text-[0.75rem] leading-snug text-ink-soft">
                          Common SAP ID &amp; password shared within a department
                        </span>
                      </span>
                    </label>
                  </div>

                  {errors.sapUserMode && (
                    <p className="mt-2 text-[0.75rem] font-semibold text-red-600 dark:text-red-400">
                      {errors.sapUserMode}
                    </p>
                  )}

                  {sapUserMode === "multi" && (
                    <div className="mt-3 space-y-4">
                      <Input
                        label="Multi-User SAP ID"
                        name="sapMultiUserId"
                        required
                        maxLength={32}
                        placeholder="Enter shared departmental SAP login ID (not a SAIL P/No)"
                        value={sapMultiUserId}
                        onChange={(e) => {
                          setSapMultiUserId(e.target.value);
                          setSapIdBlockedByDirectory(false);
                          setSapIdVerifiedSafe(false);
                          if (errors.sapMultiUserId) {
                            setErrors((prev) => ({
                              ...prev,
                              sapMultiUserId: "",
                            }));
                          }
                        }}
                        onBlur={(e) =>
                          handleBlur("sapMultiUserId", e.target.value)
                        }
                        error={errors.sapMultiUserId}
                        helperText={
                          sapIdVerifiedSafe
                            ? "Verified: does not match any SAIL Personal Number."
                            : "Must be a shared departmental SAP ID, never an individual SAIL Personal Number."
                        }
                        icon={<UserRound className="size-4" />}
                        endAdornment={
                          isCheckingSapId ? (
                            <Loader2 className="size-4 animate-spin text-primary-500" />
                          ) : sapIdVerifiedSafe ? (
                            <CheckCircle2 className="size-4 text-emerald-500" />
                          ) : null
                        }
                      />

                      {/* Multi-User Rule 1: SAP Lock Status */}
                      <div className="rounded-2xl border border-amber-500/30 bg-amber-500/[0.06] p-4 dark:border-amber-400/25 dark:bg-amber-950/25">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div>
                            <p className="text-[0.875rem] font-semibold text-ink">
                              1. Is this SAP ID currently showing{" "}
                              <span className="font-bold text-rose-600 dark:text-rose-400">
                                Locked (in red)
                              </span>
                              ? <span className="text-red-500">*</span>
                            </p>
                            <p className="mt-0.5 text-[0.75rem] leading-relaxed text-ink-soft">
                              Check the status bar at the bottom of the SAP
                              login screen. Until the ID gets locked (red status
                              message), the administrator cannot take action from
                              their end.
                            </p>
                          </div>
                          <Badge
                            tone={
                              sapMultiLockStatus === "locked"
                                ? "success"
                                : sapMultiLockStatus === "not_locked"
                                  ? "danger"
                                  : "warning"
                            }
                          >
                            {sapMultiLockStatus === "locked"
                              ? "Locked Confirmed"
                              : sapMultiLockStatus === "not_locked"
                                ? "Lock Required First"
                                : "Required"}
                          </Badge>
                        </div>

                        <div
                          role="radiogroup"
                          aria-label="SAP Multi-User Lock Status"
                          className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2"
                        >
                          <label
                            className={cn(
                              "press flex cursor-pointer items-center gap-3 rounded-2xl border px-4 py-3 transition",
                              sapMultiLockStatus === "locked"
                                ? "border-emerald-500/55 bg-emerald-500/12 text-ink ring-1 ring-emerald-500/30 dark:border-emerald-400/55 dark:bg-emerald-500/15"
                                : "border-line bg-white/70 text-ink-soft hover:border-primary-500/35 hover:text-ink dark:bg-white/[0.04]"
                            )}
                          >
                            <input
                              type="radio"
                              name="sapMultiLockStatus"
                              value="locked"
                              checked={sapMultiLockStatus === "locked"}
                              onChange={() => {
                                setSapMultiLockStatus("locked");
                                setErrors((prev) => ({
                                  ...prev,
                                  sapMultiLockStatus: "",
                                }));
                              }}
                              className="sr-only"
                            />
                            <span
                              aria-hidden
                              className={cn(
                                "grid size-4.5 shrink-0 place-items-center rounded-full border-2 transition",
                                sapMultiLockStatus === "locked"
                                  ? "border-emerald-600 dark:border-emerald-400"
                                  : "border-ink-soft/45"
                              )}
                            >
                              {sapMultiLockStatus === "locked" && (
                                <span className="size-2 rounded-full bg-emerald-600 dark:bg-emerald-400" />
                              )}
                            </span>
                            <span className="min-w-0">
                              <span className="block text-[0.875rem] font-bold text-ink">
                                Yes, Showing Locked in Red
                              </span>
                              <span className="block text-[0.75rem] leading-snug text-ink-soft">
                                Bottom status bar on SAP login displays locked in
                                red
                              </span>
                            </span>
                          </label>

                          <label
                            className={cn(
                              "press flex cursor-pointer items-center gap-3 rounded-2xl border px-4 py-3 transition",
                              sapMultiLockStatus === "not_locked"
                                ? "border-rose-500/55 bg-rose-500/12 text-ink ring-1 ring-rose-500/30 dark:border-rose-400/55 dark:bg-rose-500/15"
                                : "border-line bg-white/70 text-ink-soft hover:border-primary-500/35 hover:text-ink dark:bg-white/[0.04]"
                            )}
                          >
                            <input
                              type="radio"
                              name="sapMultiLockStatus"
                              value="not_locked"
                              checked={sapMultiLockStatus === "not_locked"}
                              onChange={() => {
                                setSapMultiLockStatus("not_locked");
                                setSapMultiAction("");
                                setErrors((prev) => ({
                                  ...prev,
                                  sapMultiLockStatus: "",
                                  sapMultiAction: "",
                                }));
                              }}
                              className="sr-only"
                            />
                            <span
                              aria-hidden
                              className={cn(
                                "grid size-4.5 shrink-0 place-items-center rounded-full border-2 transition",
                                sapMultiLockStatus === "not_locked"
                                  ? "border-rose-600 dark:border-rose-400"
                                  : "border-ink-soft/45"
                              )}
                            >
                              {sapMultiLockStatus === "not_locked" && (
                                <span className="size-2 rounded-full bg-rose-600 dark:bg-rose-400" />
                              )}
                            </span>
                            <span className="min-w-0">
                              <span className="block text-[0.875rem] font-bold text-ink">
                                No, Not Locked Yet
                              </span>
                              <span className="block text-[0.75rem] leading-snug text-ink-soft">
                                Red locked message is not displayed on SAP screen
                              </span>
                            </span>
                          </label>
                        </div>

                        {sapMultiLockStatus === "not_locked" && (
                          <div className="mt-3 flex items-start gap-2.5 rounded-xl border border-rose-500/35 bg-rose-500/10 px-3.5 py-3 text-[0.8125rem] leading-relaxed text-rose-900 dark:border-rose-400/35 dark:bg-rose-950/45 dark:text-rose-200">
                            <AlertCircle className="mt-0.5 size-4 shrink-0 text-rose-600 dark:text-rose-400" />
                            <div>
                              <p className="font-bold">
                                Explicit Lock Needed Before Proceeding
                              </p>
                              <p className="mt-0.5">
                                If the ID is not locked yet, the admin cannot
                                unlock or reset it from their end. Please attempt
                                to log in to SAP with a wrong password a few
                                more times until the status bar at the bottom
                                shows <strong>Locked</strong> in red color, then
                                select <strong>Yes, Showing Locked in Red</strong>{" "}
                                above.
                              </p>
                            </div>
                          </div>
                        )}

                        {errors.sapMultiLockStatus && (
                          <p className="mt-2 text-[0.75rem] font-semibold text-red-600 dark:text-red-400">
                            {errors.sapMultiLockStatus}
                          </p>
                        )}
                      </div>

                      {/* Multi-User Rule 2: Action When Locked */}
                      {sapMultiLockStatus === "locked" && (
                        <div className="rounded-2xl border border-sky-500/30 bg-sky-500/[0.06] p-4 dark:border-sky-400/25 dark:bg-sky-950/40">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div>
                              <p className="text-[0.875rem] font-semibold text-ink">
                                2. Choose Requested Admin Action{" "}
                                <span className="text-red-500">*</span>
                              </p>
                              <p className="mt-0.5 text-[0.75rem] leading-relaxed text-ink-soft">
                                Once the ID is locked, the admin can perform one
                                of the following two actions from their end:
                              </p>
                            </div>
                            <Badge
                              tone={sapMultiAction ? "success" : "warning"}
                            >
                              {sapMultiAction
                                ? "Action Selected"
                                : "Selection Required"}
                            </Badge>
                          </div>

                          <div
                            role="radiogroup"
                            aria-label="Requested SAP Multi-User Action"
                            className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2"
                          >
                            <label
                              className={cn(
                                "press flex cursor-pointer items-center gap-3 rounded-2xl border px-4 py-3 transition",
                                sapMultiAction === "unlock_only"
                                  ? "border-primary-500/55 bg-primary-500/12 text-ink ring-1 ring-primary-500/30 dark:border-sky-400/60 dark:bg-sky-400/15"
                                  : "border-line bg-white/70 text-ink-soft hover:border-primary-500/35 hover:text-ink dark:bg-white/[0.04]"
                              )}
                            >
                              <input
                                type="radio"
                                name="sapMultiAction"
                                value="unlock_only"
                                checked={sapMultiAction === "unlock_only"}
                                onChange={() => {
                                  setSapMultiAction("unlock_only");
                                  setErrors((prev) => ({
                                    ...prev,
                                    sapMultiAction: "",
                                  }));
                                }}
                                className="sr-only"
                              />
                              <span
                                aria-hidden
                                className={cn(
                                  "grid size-4.5 shrink-0 place-items-center rounded-full border-2 transition",
                                  sapMultiAction === "unlock_only"
                                    ? "border-primary-600 dark:border-sky-400"
                                    : "border-ink-soft/45"
                                )}
                              >
                                {sapMultiAction === "unlock_only" && (
                                  <span className="size-2 rounded-full bg-primary-600 dark:bg-sky-400" />
                                )}
                              </span>
                              <span className="min-w-0">
                                <span className="block text-[0.875rem] font-bold text-ink">
                                  Just Unlock the ID
                                </span>
                                <span className="block text-[0.75rem] leading-snug text-ink-soft">
                                  I will continue using the existing password
                                  once unlocked
                                </span>
                              </span>
                            </label>

                            <label
                              className={cn(
                                "press flex cursor-pointer items-center gap-3 rounded-2xl border px-4 py-3 transition",
                                sapMultiAction === "reset_and_unlock"
                                  ? "border-primary-500/55 bg-primary-500/12 text-ink ring-1 ring-primary-500/30 dark:border-sky-400/60 dark:bg-sky-400/15"
                                  : "border-line bg-white/70 text-ink-soft hover:border-primary-500/35 hover:text-ink dark:bg-white/[0.04]"
                              )}
                            >
                              <input
                                type="radio"
                                name="sapMultiAction"
                                value="reset_and_unlock"
                                checked={sapMultiAction === "reset_and_unlock"}
                                onChange={() => {
                                  setSapMultiAction("reset_and_unlock");
                                  setErrors((prev) => ({
                                    ...prev,
                                    sapMultiAction: "",
                                  }));
                                }}
                                className="sr-only"
                              />
                              <span
                                aria-hidden
                                className={cn(
                                  "grid size-4.5 shrink-0 place-items-center rounded-full border-2 transition",
                                  sapMultiAction === "reset_and_unlock"
                                    ? "border-primary-600 dark:border-sky-400"
                                    : "border-ink-soft/45"
                                )}
                              >
                                {sapMultiAction === "reset_and_unlock" && (
                                  <span className="size-2 rounded-full bg-primary-600 dark:bg-sky-400" />
                                )}
                              </span>
                              <span className="min-w-0">
                                <span className="block text-[0.875rem] font-bold text-ink">
                                  Reset Password &amp; Unlock ID
                                </span>
                                <span className="block text-[0.75rem] leading-snug text-ink-soft">
                                  Not sure about the current password — reset it
                                  first and then unlock
                                </span>
                              </span>
                            </label>
                          </div>

                          {errors.sapMultiAction && (
                            <p className="mt-2 text-[0.75rem] font-semibold text-red-600 dark:text-red-400">
                              {errors.sapMultiAction}
                            </p>
                          )}
                        </div>
                      )}
                    </div>
                  )}
                </div>

                {sapUserMode === "single" && (
                  <div className="space-y-3 rounded-2xl border border-sky-500/25 bg-sky-500/10 p-4 dark:border-sky-400/30 dark:bg-sky-950/45">
                    <div className="flex items-start gap-3">
                      <ShieldCheck className="mt-0.5 size-5 shrink-0 text-sky-600 dark:text-sky-300" />
                      <div className="text-[0.875rem] leading-relaxed text-ink">
                        <p className="font-bold">Security Policy</p>
                        <p className="mt-0.5 text-ink/90">
                          For security, Single User SAP password resets can only
                          be processed for the person raising the incident (
                          {user?.name}).
                        </p>
                      </div>
                    </div>

                    <label
                      className={cn(
                        "flex cursor-pointer items-start gap-3 rounded-xl border px-3.5 py-2.5 transition",
                        sapSingleConfirmed
                          ? "border-emerald-500/45 bg-emerald-500/10 text-ink dark:border-emerald-400/45 dark:bg-emerald-500/12"
                          : errors.sapSingleConfirmed
                            ? "border-red-500/50 bg-red-500/8 text-ink"
                            : "border-line bg-white/70 text-ink/90 hover:border-primary-500/40 dark:bg-white/[0.04]"
                      )}
                    >
                      <input
                        type="checkbox"
                        name="sapSingleConfirmed"
                        checked={sapSingleConfirmed}
                        onChange={(e) => {
                          setSapSingleConfirmed(e.target.checked);
                          if (errors.sapSingleConfirmed) {
                            setErrors((prev) => ({
                              ...prev,
                              sapSingleConfirmed: "",
                            }));
                          }
                        }}
                        className="mt-0.5 size-4 shrink-0 cursor-pointer accent-sky-500"
                      />
                      <span className="text-[0.8125rem] font-semibold leading-snug">
                        I confirm that this Single User SAP password reset
                        request is for my own account ({user?.name}
                        {user?.sailPNo ? ` · SAIL P/No ${user.sailPNo}` : ""}).
                      </span>
                    </label>

                    {errors.sapSingleConfirmed && (
                      <p className="text-[0.75rem] font-semibold text-red-600 dark:text-red-400">
                        {errors.sapSingleConfirmed}
                      </p>
                    )}
                  </div>
                )}
              </div>
            )}

            {isEssPasswordType && (
              <div className="rounded-2xl border border-amber-500/25 bg-amber-500/5 p-4 dark:border-amber-400/25 dark:bg-amber-950/20">
                <Input
                  label="Affected Employee's Ticket No."
                  name="affectedTicketNo"
                  required
                  maxLength={6}
                  placeholder="Enter 6-digit ticket number"
                  value={formData.affectedTicketNo}
                  onChange={(e) =>
                    handleFieldChange("affectedTicketNo", e.target.value)
                  }
                  onBlur={(e) =>
                    handleBlur("affectedTicketNo", e.target.value)
                  }
                  error={errors.affectedTicketNo}
                  helperText="Enter the 6-digit ticket number of the colleague needing an ESS password reset."
                  icon={<UserRound className="size-4" />}
                />
              </div>
            )}

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div>
                <Select
                  label="Department"
                  required
                  disabled={isLoadingDepts}
                  placeholder={
                    isLoadingDepts ? "Loading departments..." : "Choose department"
                  }
                  value={formData.department}
                  onValueChange={(val) => handleFieldChange("department", val)}
                  options={departmentOptions}
                  error={errors.department}
                />
                {errors.department && (
                  <p className="mt-1.5 text-[0.75rem] font-medium text-red-600 dark:text-red-400">
                    {errors.department}
                  </p>
                )}
              </div>

              <Input
                label="Location"
                name="location"
                required
                placeholder="e.g. SMS-II Control Room / Room 204"
                value={formData.location}
                onChange={(e) => handleFieldChange("location", e.target.value)}
                onBlur={(e) => handleBlur("location", e.target.value)}
                error={errors.location}
                icon={<MapPin className="size-4" />}
              />
            </div>
          </div>
        </section>

        {/* Card 2: Title & Description */}
        <section
          className={cn(
            panelGlassClass,
            "transition-opacity duration-200",
            !isCard2Unlocked && "opacity-75"
          )}
        >
          <span
            aria-hidden
            className="pointer-events-none absolute inset-x-8 -top-px h-px bg-gradient-to-r from-transparent via-violet-400/75 to-transparent"
          />
          <span
            aria-hidden
            className="pointer-events-none absolute -right-12 -top-12 size-40 rounded-full bg-violet-400 opacity-15 blur-3xl dark:opacity-25"
          />

          <div className="relative flex flex-wrap items-center justify-between gap-3 border-b border-sky-500/15 pb-4 dark:border-sky-400/15">
            <div className="flex items-center gap-3">
              <span className="grid size-10 shrink-0 place-items-center rounded-2xl bg-violet-500/15 text-violet-700 ring-1 ring-violet-500/35 dark:bg-violet-400/20 dark:text-violet-300 dark:ring-violet-400/45">
                <FileText className="size-5" />
              </span>
              <div>
                <h2 className="bg-gradient-to-r from-violet-700 via-purple-600 to-fuchsia-600 bg-clip-text font-heading text-[1.1875rem] font-extrabold leading-tight tracking-[-0.015em] text-transparent dark:from-violet-300 dark:via-purple-200 dark:to-fuchsia-300">
                  2 · Title &amp; Description
                </h2>
                <p className="mt-0.5 text-[0.75rem] font-medium text-ink-soft">
                  Short job title and detailed symptom description
                </p>
              </div>
            </div>

            <Badge
              tone={
                !isCard2Unlocked
                  ? "neutral"
                  : isCard2Valid
                    ? "success"
                    : "info"
              }
            >
              {!isCard2Unlocked && <LockKeyhole className="size-3" />}
              {!isCard2Unlocked
                ? "Complete Step 1 to Unlock"
                : isCard2Valid
                  ? "Complete"
                  : "Step 2 Active"}
            </Badge>
          </div>

          <fieldset
            disabled={!isCard2Unlocked}
            className={cn(
              "relative m-0 mt-5 min-w-0 space-y-5 border-0 p-0 transition-opacity duration-200",
              !isCard2Unlocked && "pointer-events-none select-none opacity-55"
            )}
          >
            <div>
              <div className="mb-1.5 flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <label
                    htmlFor="raise-job-title"
                    className="text-sm font-semibold text-ink"
                  >
                    Job Title <span className="text-red-500">*</span>
                  </label>
                  <InfoTooltip
                    title={
                      <div>
                        <p className="font-bold text-ink">Subject Line Tip</p>
                        <p className="mt-1 text-ink-soft">
                          Think of this as the <strong>Subject Line</strong> of
                          an email. Provide a concise, clear summary (max 25
                          characters).
                        </p>
                      </div>
                    }
                  >
                    <button
                      type="button"
                      aria-label="Job Title guidance"
                      className="text-ink-soft transition hover:text-primary-600 dark:hover:text-sky-300"
                    >
                      <CircleHelp className="size-4" />
                    </button>
                  </InfoTooltip>
                </div>
                <span
                  className={cn(
                    "rounded-full px-2 py-0.5 font-mono text-[0.6875rem] font-bold",
                    formData.jobTitle.length >= 22
                      ? "bg-amber-500/15 text-amber-700 dark:text-amber-300"
                      : "bg-sky-500/12 text-ink-soft"
                  )}
                >
                  {formData.jobTitle.length} / 25
                </span>
              </div>
              <Input
                id="raise-job-title"
                name="jobTitle"
                required
                maxLength={25}
                placeholder="Brief headline of the problem"
                value={formData.jobTitle}
                onChange={(e) => handleFieldChange("jobTitle", e.target.value)}
                onBlur={(e) => handleBlur("jobTitle", e.target.value)}
                error={errors.jobTitle}
                icon={<Sparkles className="size-4" />}
              />
            </div>

            <div>
              <div className="mb-1.5 flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <label
                    htmlFor="raise-description"
                    className="text-sm font-semibold text-ink"
                  >
                    Detailed Description{" "}
                    <span className="text-red-500">*</span>
                  </label>
                  <InfoTooltip
                    title={
                      <div>
                        <p className="font-bold text-ink">Description Tip</p>
                        <p className="mt-1 text-ink-soft">
                          Think of this as the <strong>Body</strong> of an
                          email. Include error messages, affected system/asset,
                          and any steps already tried.
                        </p>
                      </div>
                    }
                  >
                    <button
                      type="button"
                      aria-label="Detailed Description guidance"
                      className="text-ink-soft transition hover:text-primary-600 dark:hover:text-sky-300"
                    >
                      <CircleHelp className="size-4" />
                    </button>
                  </InfoTooltip>
                </div>
                <span className="text-[0.6875rem] font-medium text-ink-soft">
                  {formData.description.trim().length} characters
                </span>
              </div>
              <Textarea
                id="raise-description"
                name="description"
                required
                rows={5}
                placeholder="Describe exact symptoms, error codes, workstation/IP/printer details, or steps already tried..."
                value={formData.description}
                onChange={(e) =>
                  handleFieldChange("description", e.target.value)
                }
                onBlur={(e) => handleBlur("description", e.target.value)}
                error={errors.description}
              />
            </div>
          </fieldset>
        </section>

        {/* Card 3: Contact & Submit */}
        <section
          className={cn(
            panelGlassClass,
            "transition-opacity duration-200",
            !isCard3Unlocked && "opacity-75"
          )}
        >
          <span
            aria-hidden
            className="pointer-events-none absolute inset-x-8 -top-px h-px bg-gradient-to-r from-transparent via-teal-400/75 to-transparent"
          />
          <span
            aria-hidden
            className="pointer-events-none absolute -right-12 -top-12 size-40 rounded-full bg-teal-400 opacity-15 blur-3xl dark:opacity-25"
          />

          <div className="relative flex flex-wrap items-center justify-between gap-3 border-b border-sky-500/15 pb-4 dark:border-sky-400/15">
            <div className="flex items-center gap-3">
              <span className="grid size-10 shrink-0 place-items-center rounded-2xl bg-teal-500/15 text-teal-700 ring-1 ring-teal-500/35 dark:bg-teal-400/20 dark:text-teal-300 dark:ring-teal-400/45">
                <Phone className="size-5" />
              </span>
              <div>
                <h2 className="bg-gradient-to-r from-teal-700 via-emerald-600 to-cyan-600 bg-clip-text font-heading text-[1.1875rem] font-extrabold leading-tight tracking-[-0.015em] text-transparent dark:from-teal-300 dark:via-emerald-200 dark:to-cyan-300">
                  3 · Contact &amp; Submit
                </h2>
                <p className="mt-0.5 text-[0.75rem] font-medium text-ink-soft">
                  Reachable CUG or PAX contact number and final submission
                </p>
              </div>
            </div>

            <Badge
              tone={
                !isCard3Unlocked
                  ? "neutral"
                  : isCard3Valid
                    ? "success"
                    : "info"
              }
            >
              {!isCard3Unlocked && <LockKeyhole className="size-3" />}
              {!isCard3Unlocked
                ? "Complete Step 2 to Unlock"
                : isCard3Valid
                  ? "Ready to Submit"
                  : "Step 3 Active"}
            </Badge>
          </div>

          <div className="relative mt-5 flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
            <fieldset
              disabled={!isCard3Unlocked}
              className={cn(
                "m-0 min-w-0 flex-1 border-0 p-0 transition-opacity duration-200",
                !isCard3Unlocked && "pointer-events-none select-none opacity-55"
              )}
            >
              <div className="mb-1.5 flex items-center gap-1.5">
                <label
                  htmlFor="raise-contact"
                  className="text-sm font-semibold text-ink"
                >
                  Contact Number <span className="text-red-500">*</span>
                </label>
                <InfoTooltip
                  title={
                    <div className="space-y-1.5">
                      <p className="font-bold text-ink">Contact Number Rules</p>
                      <ul className="list-disc space-y-1 pl-4 text-ink-soft">
                        <li>
                          <strong>Executives:</strong> 10-digit CUG mobile
                          number (e.g. <code>943479xxxx</code>).
                        </li>
                        <li>
                          <strong>Non-Executives:</strong> 5-digit Department
                          PAX No. or any relevant executive&apos;s 10-digit CUG
                          mobile number.
                        </li>
                      </ul>
                    </div>
                  }
                >
                  <button
                    type="button"
                    aria-label="Contact number rules"
                    className="text-ink-soft transition hover:text-primary-600 dark:hover:text-sky-300"
                  >
                    <CircleHelp className="size-4" />
                  </button>
                </InfoTooltip>
              </div>
              <Input
                id="raise-contact"
                name="contactNumber"
                required
                maxLength={10}
                placeholder="10 digit CUG (943479xxxx) OR Dept PAX No"
                value={formData.contactNumber}
                onChange={(e) =>
                  handleFieldChange("contactNumber", e.target.value)
                }
                onBlur={(e) => handleBlur("contactNumber", e.target.value)}
                error={errors.contactNumber}
                icon={<Phone className="size-4" />}
              />
            </fieldset>

            <div className="flex shrink-0 flex-wrap items-center gap-3">
              <Button
                type="button"
                variant="outline"
                disabled={isSubmitting}
                onClick={handleReset}
                className="gap-2"
              >
                <RotateCcw className="size-4" />
                Reset
              </Button>
              <Button
                type="submit"
                variant="primary"
                size="lg"
                disabled={!isCard3Unlocked || isSubmitting}
                loading={isSubmitting}
                className="min-w-[12.5rem] gap-2 shadow-[0_0.75rem_2rem_-0.5rem_rgb(2_132_199/0.75)]"
              >
                <Send className="size-4" />
                {isSubmitting ? "Submitting..." : "Submit Incident"}
              </Button>
            </div>
          </div>
        </section>
      </div>

      {/* Right 4-col Sticky Summary & Requestor Identity Sidebar */}
      <aside className="space-y-5 lg:col-span-4 lg:sticky lg:top-[5.75rem]">
        {/* Requestor Card */}
        <div className={panelGlassClass}>
          <span
            aria-hidden
            className="pointer-events-none absolute inset-x-8 -top-px h-px bg-gradient-to-r from-transparent via-primary-400/75 to-transparent"
          />
          <div className="relative flex items-center gap-3 border-b border-sky-500/15 pb-4 dark:border-sky-400/15">
            <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-gradient-to-br from-primary-500 to-sky-600 font-heading text-base font-extrabold text-white shadow-sm">
              {user?.name ? user.name.charAt(0).toUpperCase() : "U"}
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-[0.6875rem] font-bold uppercase tracking-wider text-ink-soft">
                Requestor Profile
              </p>
              <p className="truncate font-heading text-[1rem] font-bold text-ink">
                {user?.name?.toUpperCase() || "Authorized User"}
              </p>
            </div>
            {user?.ticketNo && (
              <span className="shrink-0 rounded-full border border-sky-500/25 bg-sky-500/10 px-2.5 py-1 font-mono text-[0.75rem] font-bold text-sky-700 dark:border-sky-400/30 dark:bg-sky-400/15 dark:text-sky-300">
                #{user.ticketNo}
              </span>
            )}
          </div>

          <dl className="relative mt-4 space-y-2.5 text-[0.8125rem]">
            <div className="flex items-center justify-between gap-2">
              <dt className="text-ink-soft">Contact Rule</dt>
              <dd className="font-semibold text-ink">
                {isExecutive ? "Executive CUG (10-digit)" : "5-digit PAX or Exec CUG"}
              </dd>
            </div>
            {user?.department && (
              <div className="flex items-center justify-between gap-2">
                <dt className="text-ink-soft">Home Dept</dt>
                <dd className="truncate font-semibold text-ink">
                  {user.department}
                </dd>
              </div>
            )}
            {isAdmin && raiseFor === "other" && (
              <div className="flex items-center justify-between gap-2 rounded-xl border border-primary-500/20 bg-primary-500/8 px-3 py-2">
                <dt className="font-medium text-ink-soft">Raising For</dt>
                <dd className="truncate font-bold text-primary-700 dark:text-sky-300">
                  {foundUser ? foundUser.name : "Pending lookup"}
                </dd>
              </div>
            )}
          </dl>
        </div>

        {/* Live Ticket Readiness & Preview Card */}
        <div className={panelGlassClass}>
          <span
            aria-hidden
            className="pointer-events-none absolute inset-x-8 -top-px h-px bg-gradient-to-r from-transparent via-emerald-400/70 to-transparent"
          />

          <div className="relative flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <ShieldCheck className="size-4.5 text-emerald-600 dark:text-emerald-400" />
              <h3 className="font-heading text-[0.95rem] font-bold text-ink">
                Readiness Checklist
              </h3>
            </div>
            <Badge tone={progressPct === 100 ? "success" : "info"}>
              {completedCount}/{checklistItems.length}
            </Badge>
          </div>

          <div className="relative mt-3 h-1.5 w-full overflow-hidden rounded-full bg-slate-900/10 dark:bg-white/10">
            <div
              className={cn(
                "h-full rounded-full transition-all duration-300",
                progressPct === 100
                  ? "bg-gradient-to-r from-emerald-500 to-teal-400"
                  : "bg-gradient-to-r from-primary-500 to-cyan-400"
              )}
              style={{ width: `${Math.max(6, progressPct)}%` }}
            />
          </div>

          <ul className="relative mt-4 space-y-2">
            {checklistItems.map((item) => (
              <li
                key={item.label}
                className="flex items-center justify-between gap-2 text-[0.8125rem]"
              >
                <span
                  className={cn(
                    "font-medium transition-colors",
                    item.done ? "text-ink" : "text-ink-soft"
                  )}
                >
                  {item.label}
                </span>
                {item.done ? (
                  <CheckCircle2 className="size-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                ) : (
                  <AlertCircle className="size-4 shrink-0 text-ink-soft/40" />
                )}
              </li>
            ))}
          </ul>

          <div className="relative mt-4 space-y-2 border-t border-sky-500/15 pt-4 text-[0.75rem] dark:border-sky-400/15">
            <p className="font-bold uppercase tracking-wider text-ink-soft">
              Live Preview
            </p>
            <div className="tile space-y-1.5 rounded-2xl p-3 dark:bg-white/[0.04]">
              <div className="flex flex-wrap items-center gap-1.5">
                <Badge tone="primary">
                  {formData.incidentType || "No Type"}
                </Badge>
                <Badge
                  tone={
                    formData.priority === "High"
                      ? "danger"
                      : formData.priority === "Medium"
                        ? "warning"
                        : "info"
                  }
                >
                  {formData.priority} Priority
                </Badge>
              </div>
              <p className="truncate font-heading text-[0.875rem] font-bold text-ink">
                {formData.jobTitle.trim() || "Untitled Incident"}
              </p>
              <p className="flex items-center gap-1.5 truncate text-ink-soft">
                <Building2 className="size-3.5 shrink-0" />
                <span>
                  {selectedDeptName || "Department pending"}
                  {formData.location.trim()
                    ? ` · ${formData.location.trim()}`
                    : ""}
                </span>
              </p>
            </div>
          </div>
        </div>
      </aside>
    </form>
  );
}
