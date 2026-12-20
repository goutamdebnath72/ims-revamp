"use client";

import { DepartmentField } from "./DepartmentField";
import { useEmployeeLookup } from "@/hooks/useEmployeeLookup";
import { ownContactFor } from "@/lib/raise-contact";
import { suggestionFor } from "@/lib/raise-location";
import { paxSuggestion } from "@/lib/raise-pax";
import { usePaxForLocation } from "./usePaxForLocation";
import { AreaPaxField } from "./AreaPaxField";
import { PaxListedTick } from "./PaxListedTick";
import { askListedTick } from "@/lib/raise-pax-listed";
import { areaPaxProblem } from "@/lib/raise-area-pax";
import { buildChecklist } from "@/lib/raise-checklist";
import { buildPayload, submitProblems } from "@/lib/raise-submit";
import { hasOwnWork } from "@/lib/raiseDraftRules";
import { FollowUpNote } from "@/components/raise/FollowUpNote";
import { whoIsItAbout } from "@/lib/raise-subject";
import { onBehalfOfFor } from "@/lib/phone-call";
import { callerProblem, cleanCallerPart, CALLER_NAME_MAX, CALLER_ORG_MAX, CALLER_ORGANISATIONS } from "@/lib/outside-caller";
import { useAutoFill } from "./useAutoFill";
import { OnBehalfNote } from "./OnBehalfNote";
import { capitalsInPlace } from "./capitalsInPlace";
import { isExecutiveTicket, JOB_TITLE_MAX } from "@/lib/raise-rules";
import { useRememberedPlaces } from "./useRememberedPlaces";
import { planDepartment } from "@/lib/raise-department";
import * as React from "react";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import useSWR from "swr";
import {
  BookmarkCheck,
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
  Sparkles,
  Trash2,
  UserCheck,
  UserPlus,
  UserRound,
  UsersRound,
} from "lucide-react";
import InfoTooltip from "@/components/InfoTooltip";
import { BiometricTroubleshooter, CctvTroubleshooter, EpmsTroubleshooter, NetworkTroubleshooter, SapGuiInstallTroubleshooter, SrmTroubleshooter, preloadChecks } from "@/components/raise/lazyChecks";
import { ImageAttachments } from "@/components/raise/ImageAttachments";
import { SapPasswordTriageSection } from "@/components/raise/SapPasswordTriageSection";
import { RaiseSidebarSummary } from "@/components/raise/RaiseSidebarSummary";
import {
  ResumeProvider,
  type ResumeContextValue,
} from "@/components/raise/resume/ResumeContext";
import {
  SAIL_PNO_PATTERN,
  initialFormState,
  isBiometricIncidentType,
  isCctvIncidentType,
  isEpmsIncidentType,
  isSapGuiInstallIncidentType,
  isSrmIncidentType,
  isConnectivityIncidentType,
  panelGlassClass,
  priorities,
  validateRaiseField,
} from "@/components/raise/constants";
import type {
  BiometricDraftSnapshot,
  CctvDraftSnapshot,
  CheckDraftSnapshot,
  NeedDraftSnapshot,
  SapGuiDraftSnapshot,
  ChecklistItem,
  ConnectivityDraftSnapshot,
  ConnectivityTriageState,
  FieldValidationContext,
  PreparedImage,
  RaiseDraftSnapshot,
  RaiseIncidentFormData,
  RaiseIncidentFormProps,
  SapMultiAction,
  SapMultiLockStatus,
  SapUserMode,
} from "@/components/raise/types";
import { Badge, Button, ChoiceChips, Input, Select, SuggestInput, TicketNoInput, Textarea } from "@/components/ui";
import { cn } from "dsp-shared/cn";
import SlideSwitch from "dsp-shared/SlideSwitch";
import { jsonFetcher } from "@/lib/fetcher";
import type { SaveFailure, SaveState } from "@/lib/resumeCopy";
import { citName } from "dsp-shared/citName";
import type {
  DepartmentDTO,
  IncidentTypeDTO,
  UserSummaryDTO,
} from "@/lib/types";

const fetcher = jsonFetcher;

interface ServerDraft {
  snapshot?: RaiseDraftSnapshot;
  lastAnchor?: string | null;
  updatedAt?: string;
}

/** Keeps the version monotonic: an older response arriving late must not move it back. */
const newerOf = (a: string | null, b: string | undefined): string | null =>
  !b ? a : !a || b > a ? b : a;

export default function RaiseIncidentForm({
  onSubmit,
  isSubmitting,
}: RaiseIncidentFormProps) {
  const router = useRouter();
  const { data: session } = useSession();
  const user = session?.user;
  const iAmExecutive = isExecutiveTicket(user?.ticketNo);
  const isAdmin = user?.role === "admin" || user?.role === "sys_admin";

  // The optional pictures (components/raise/ImageAttachments.tsx): kept in memory only, sent by the page after the incident is created.
  const [images, setImages] = React.useState<PreparedImage[]>([]);
  const [raiseFor, setRaiseFor] = React.useState<"self" | "other">("self");
  const [affectedTicketNoInput, setAffectedTicketNoInput] = React.useState("");
  // An admin's "Another User" is either a DSP employee (I verify the ticket) or a caller who is not (CISF, a contractor): for that one I ask a name and an organisation instead (lib/outside-caller.ts).
  const [callerKind, setCallerKind] = React.useState<"dsp" | "outside">("dsp");
  const [callerName, setCallerName] = React.useState("");
  const [callerOrg, setCallerOrg] = React.useState("");

  const [formData, setFormData] =
    React.useState<RaiseIncidentFormData>(initialFormState);
  const [sapUserMode, setSapUserMode] = React.useState<SapUserMode>("");
  const [sapMultiUserId, setSapMultiUserId] = React.useState("");
  const [isCheckingSapId, setIsCheckingSapId] = React.useState(false);
  const [sapIdBlockedByDirectory, setSapIdBlockedByDirectory] =
    React.useState(false);
  const [sapIdVerifiedSafe, setSapIdVerifiedSafe] = React.useState(false);
  const [sapMultiLockStatus, setSapMultiLockStatus] =
    React.useState<SapMultiLockStatus>("");
  const [sapMultiAction, setSapMultiAction] =
    React.useState<SapMultiAction>("");
  const [sapSingleConfirmed, setSapSingleConfirmed] = React.useState(false);
  const [connectivityTriage, setConnectivityTriage] =
    React.useState<ConnectivityTriageState>({
      isReadyToProceed: false,
      resolvedByUser: false,
      summaryLines: [],
    });
  const [biometricTriage, setBiometricTriage] =
    React.useState<ConnectivityTriageState>({
      isReadyToProceed: false,
      resolvedByUser: false,
      summaryLines: [],
    });
  const [cctvTriage, setCctvTriage] =
    React.useState<ConnectivityTriageState>({
      isReadyToProceed: false,
      resolvedByUser: false,
      summaryLines: [],
    });
  // The SRM Portal and EPMS Password types share one "What do you need?" check (lib/need-check.ts); only one of the two types is chosen at a time.
  const [needTriage, setNeedTriage] =
    React.useState<ConnectivityTriageState>({
      isReadyToProceed: false,
      resolvedByUser: false,
      summaryLines: [],
    });
  const [needSnapshot, setNeedSnapshot] =
    React.useState<CheckDraftSnapshot | null>(null);
  const [restoredNeedDraft, setRestoredNeedDraft] =
    React.useState<CheckDraftSnapshot | null>(null);
  const [cctvSnapshot, setCctvSnapshot] =
    React.useState<CctvDraftSnapshot | null>(null);
  const [restoredCctvDraft, setRestoredCctvDraft] =
    React.useState<CctvDraftSnapshot | null>(null);
  const [connectivitySnapshot, setConnectivitySnapshot] =
    React.useState<ConnectivityDraftSnapshot | null>(null);
  const [biometricSnapshot, setBiometricSnapshot] =
    React.useState<BiometricDraftSnapshot | null>(null);
  const [restoredConnectivityDraft, setRestoredConnectivityDraft] =
    React.useState<ConnectivityDraftSnapshot | null>(null);
  const [restoredBiometricDraft, setRestoredBiometricDraft] =
    React.useState<BiometricDraftSnapshot | null>(null);
  const [draftVersion, setDraftVersion] = React.useState(0);
  const [hasLoadedServerDraft, setHasLoadedServerDraft] = React.useState(false);
  const [resumedAt, setResumedAt] = React.useState<string | null>(null);
  const [restartArming, setRestartArming] = React.useState(false);
  const [restartArmed, setRestartArmed] = React.useState(false);
  // A draft saved from another tab or PC while this screen was open (see checkForRemoteChange).
  const [draftConflict, setDraftConflict] = React.useState<ServerDraft | null>(null);
  const [saveNonce, setSaveNonce] = React.useState(0);
  // Is the draft on the server right now? Shown by the "your work is saved" notices (components/raise/resume).
  const [saveState, setSaveState] = React.useState<SaveState>("idle");
  const [saveFailure, setSaveFailure] = React.useState<SaveFailure | null>(null);
  const [savedAt, setSavedAt] = React.useState<string | null>(null);
  const saveStateRef = React.useRef<SaveState>("idle");
  React.useEffect(() => {
    saveStateRef.current = saveState;
  }, [saveState]);
  const [errors, setErrors] = React.useState<Record<string, string>>({});

  const lastAnchorRef = React.useRef<string>("raise-anchor-card-1");
  const lastSavedJsonRef = React.useRef<string>("");
  const debounceSaveTimerRef = React.useRef<number | null>(null);
  // The save that is on its way to the server (if any): a reset waits for it, so that a late save can never bring back a draft the person has just cleared.
  const inFlightSaveRef = React.useRef<Promise<unknown> | null>(null);
  // The server's `updated_at` of the draft as this screen last saw it (loaded, or returned by its own save): the draft's version.
  const knownUpdatedAtRef = React.useRef<string | null>(null);
  const savesInFlightRef = React.useRef(0);
  const conflictRef = React.useRef(false);
  const lastRemoteCheckRef = React.useRef(0);
  const spotlightClearTimerRef = React.useRef<number | null>(null);
  const dirtyDraftPayloadRef = React.useRef<{
    snapshot: RaiseDraftSnapshot;
    lastAnchor: string;
  } | null>(null);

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
  const isConnectivityType = isConnectivityIncidentType(formData.incidentType);
  const isBiometricType = isBiometricIncidentType(formData.incidentType);
  const isCctvType = isCctvIncidentType(formData.incidentType);
  const isSrmType = isSrmIncidentType(formData.incidentType);
  const isEpmsType = isEpmsIncidentType(formData.incidentType);
  const isSapGuiType = isSapGuiInstallIncidentType(formData.incidentType);
  const isNeedCheckType = isSrmType || isEpmsType || isSapGuiType;
  // the saved answer of the check, for the one that is on the screen
  const restoredNeedAnswer = restoredNeedDraft && "need" in restoredNeedDraft ? restoredNeedDraft : null;
  const restoredSapGuiAnswers: SapGuiDraftSnapshot | null = restoredNeedDraft && "os" in restoredNeedDraft ? restoredNeedDraft : null;

  // The affected person's ticket is verified against the employee directory in two places: the admin's "Another User" box, and the colleague of an ESS password reset. Their department then fills the Department box (lib/raise-department.ts).
  const outsideOn = isAdmin && raiseFor === "other" && callerKind === "outside";
  const outsideCaller = React.useMemo(() => (outsideOn ? { name: callerName, org: callerOrg } : null), [outsideOn, callerName, callerOrg]);
  const { found: foundUser, error: lookupError, loading: isLookingUp } = useEmployeeLookup(affectedTicketNoInput, isAdmin && raiseFor === "other" && !outsideOn);
  const essAffectedLookup = useEmployeeLookup(formData.affectedTicketNo, isEssPasswordType);
  const myRecord = useEmployeeLookup(user?.ticketNo ?? "", iAmExecutive && raiseFor === "self" && !isEssPasswordType);
  // WHO THE INCIDENT IS ABOUT (lib/raise-subject.ts): yourself, or the affected person. Department, contact number rule and number, and remembered locations all follow THAT person; nothing of the person raising it is used.
  const subject = React.useMemo(
    () =>
      whoIsItAbout({
        essPasswordType: isEssPasswordType,
        essAffected: essAffectedLookup.found ? { ticketNo: essAffectedLookup.found.ticketNo, name: essAffectedLookup.found.name, code: essAffectedLookup.found.department?.code, contactNo: essAffectedLookup.found.contactNo } : undefined,
        otherMode: isAdmin && raiseFor === "other",
        otherFound: foundUser ? { ticketNo: foundUser.ticketNo, name: foundUser.name, code: foundUser.department?.code, contactNo: foundUser.contactNo } : undefined,
        outsideCaller,
        me: { ticketNo: user?.ticketNo ?? "", name: user?.name, code: user?.departmentCode, contactNo: myRecord.found?.contactNo },
      }),
    [isEssPasswordType, essAffectedLookup.found, isAdmin, raiseFor, foundUser, outsideCaller, user?.ticketNo, user?.name, user?.departmentCode, myRecord.found?.contactNo]
  );
  const isExecutive = subject.known && isExecutiveTicket(subject.ticketNo);
  // Until the affected person's ticket is verified, what follows the ticket box stays locked: for an admin's "Another User" the type, priority and location; for an ESS password reset the location (the department already waits, and the cards below stay locked because they need it).
  const lockedForTicket = !subject.known;
  const lockedForOtherTicket = lockedForTicket && isAdmin && raiseFor === "other";
  // I give admins and sup-admins no way out of a self-check; standard users keep it (lib/phone-call.ts). I also tell each check who the caller is, so it can word its questions.
  const onBehalfOf = onBehalfOfFor(isAdmin && raiseFor === "other", subject.known ? subject.name : null);
  const departmentPlan = React.useMemo(() => planDepartment(departmentsData, subject), [departmentsData, subject]);
  // Keep the box in step with the plan: filled when the department is known, emptied while the person is not (so a department of someone else is never left behind).
  React.useEffect(() => {
    const wanted = departmentPlan.kind === "known" ? departmentPlan.id : departmentPlan.kind === "waiting" || departmentPlan.kind === "none" ? "" : null;
    if (wanted !== null && formData.department !== wanted) handleFieldChange("department", wanted);
    // handleFieldChange is re-made every render; the plan and the box's value are what matter
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [departmentPlan, formData.department]);

  // The Contact Number box. An executive's opens filled with their own CUG from the employee record (lib/raise-contact.ts). Everybody else gives a department PAX; the PAX directory (lib/raise-pax.ts) offers the ones already recorded for this location of this department: one is filled in, several are listed behind a chevron. "Their own" and "this department" are the affected person's when the incident is raised on their behalf. Nothing is filled over what the person has typed or cleared (until "Start over").
  const contactTouchedRef = React.useRef(false);
  const locationTouchedRef = React.useRef(false);
  // A caller who is not a DSP employee has no ticket, so I look nothing up under a ticket for them (an empty ticket would mean the admin's own).
  const hasTicketSubject = subject.known && !subject.caller;
  const paxHere = usePaxForLocation(hasTicketSubject ? (subject.other ? subject.ticketNo : "") : null, formData.location, hasTicketSubject);
  // A non-executive's Contact Number box gets them (one is filled in); an executive never has one filled in, but the Area PAX box lists them behind its chevron.
  // The "listed in the PAX directory" tick (lib/raise-pax-listed.ts): kept as the number it was ticked for, so changing the number un-ticks it
  const [paxTickedFor, setPaxTickedFor] = React.useState("");
  const paxPlan = React.useMemo(() => paxSuggestion(isExecutive, paxHere), [isExecutive, paxHere]);
  useAutoFill(isExecutive ? ownContactFor(true, subject.known ? subject.contactNo : null) : paxPlan.fill, formData.contactNumber, contactTouchedRef, (v) => setFormData((prev) => ({ ...prev, contactNumber: v })));

  // The Location box remembers where the person worked before (lib/raise-location.ts): it opens with the place used last (empty the first time); an executive, whose area may cover several places, also gets a chevron listing them all. Again the places are the affected person's when raised on their behalf. Typing stays free; a box the person has typed in or cleared is never refilled (until "Start over").
  const rememberedPlaces = useRememberedPlaces(hasTicketSubject ? (subject.other ? subject.ticketNo : "") : null);
  const placeSuggestion = React.useMemo(() => suggestionFor(isExecutive, rememberedPlaces), [isExecutive, rememberedPlaces]);
  useAutoFill(placeSuggestion.fill, formData.location, locationTouchedRef, (v) => setFormData((prev) => ({ ...prev, location: v })));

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
    setRestartArmed(false);
    if (name === "jobTitle" || name === "description") {
      lastAnchorRef.current = "raise-anchor-card-2";
    } else if (name === "location") {
      locationTouchedRef.current = true;
      lastAnchorRef.current = "raise-anchor-card-1";
    } else if (name === "contactNumber") {
      contactTouchedRef.current = true;
      lastAnchorRef.current = "raise-anchor-card-3";
    } else {
      lastAnchorRef.current = "raise-anchor-card-1";
    }

    if (name === "incidentType") {
      const nextIsSap = rawValue.toLowerCase().includes("sap password");
      const nextIsConnectivity = isConnectivityIncidentType(rawValue);
      const nextIsBiometric = isBiometricIncidentType(rawValue);
      const nextIsCctv = isCctvIncidentType(rawValue);
      const nextIsSrm = isSrmIncidentType(rawValue);
      const nextIsEpms = isEpmsIncidentType(rawValue);
      const nextIsSapGui = isSapGuiInstallIncidentType(rawValue);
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
      if (!nextIsConnectivity) {
        setConnectivityTriage({
          isReadyToProceed: false,
          resolvedByUser: false,
          summaryLines: [],
        });
        setConnectivitySnapshot(null);
        // Forget the restored draft too, or choosing a connectivity type again would replay the old answers.
        setRestoredConnectivityDraft(null);
      }
      if (!nextIsBiometric) {
        setBiometricTriage({
          isReadyToProceed: false,
          resolvedByUser: false,
          summaryLines: [],
        });
        setBiometricSnapshot(null);
        setRestoredBiometricDraft(null);
      }
      if (!nextIsCctv) {
        setCctvTriage({
          isReadyToProceed: false,
          resolvedByUser: false,
          summaryLines: [],
        });
        setCctvSnapshot(null);
        setRestoredCctvDraft(null);
      }
      // Leaving the check, or changing from the SRM check to the EPMS one (or back), forgets the answer.
      if ((!nextIsSrm && !nextIsEpms && !nextIsSapGui) || nextIsSrm !== isSrmType || nextIsEpms !== isEpmsType || nextIsSapGui !== isSapGuiType) {
        setNeedTriage({
          isReadyToProceed: false,
          resolvedByUser: false,
          summaryLines: [],
        });
        setNeedSnapshot(null);
        setRestoredNeedDraft(null);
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

  const handleConnectivityStateChange = React.useCallback(
    (nextState: ConnectivityTriageState) => {
      setConnectivityTriage(nextState);
      if (nextState.isReadyToProceed) {
        setErrors((prev) =>
          prev.connectivityCheck ? { ...prev, connectivityCheck: "" } : prev
        );
      }
    },
    []
  );

  const handleBiometricStateChange = React.useCallback(
    (nextState: ConnectivityTriageState) => {
      setBiometricTriage(nextState);
      if (nextState.isReadyToProceed) {
        setErrors((prev) =>
          prev.biometricCheck ? { ...prev, biometricCheck: "" } : prev
        );
      }
    },
    []
  );

  const handleCctvStateChange = React.useCallback(
    (nextState: ConnectivityTriageState) => {
      setCctvTriage(nextState);
      if (nextState.isReadyToProceed) {
        setErrors((prev) =>
          prev.cctvCheck ? { ...prev, cctvCheck: "" } : prev
        );
      }
    },
    []
  );

  const handleNeedStateChange = React.useCallback(
    (nextState: ConnectivityTriageState) => {
      setNeedTriage(nextState);
      if (nextState.isReadyToProceed) {
        setErrors((prev) =>
          prev.needCheck ? { ...prev, needCheck: "" } : prev
        );
      }
    },
    []
  );

  const triggerSpotlight = React.useCallback((anchorId: string) => {
    window.setTimeout(() => {
      const target =
        document.getElementById(anchorId) ??
        document.getElementById("raise-anchor-card-1");
      if (!target) return;

      target.scrollIntoView({ behavior: "smooth", block: "center" });
      target.classList.remove("resume-spotlight");
      void target.offsetWidth;
      target.classList.add("resume-spotlight");

      if (spotlightClearTimerRef.current !== null) {
        window.clearTimeout(spotlightClearTimerRef.current);
      }
      spotlightClearTimerRef.current = window.setTimeout(() => {
        target.classList.remove("resume-spotlight");
      }, 2900);
    }, 240);
  }, []);

  const currentDraftSnapshot = React.useMemo<RaiseDraftSnapshot>(
    () => ({
      raiseFor,
      affectedTicketNoInput,
      callerKind,
      callerName,
      callerOrg,
      formData,
      sapUserMode,
      sapMultiUserId,
      sapMultiLockStatus,
      sapMultiAction,
      sapSingleConfirmed,
      connectivity: isConnectivityType ? connectivitySnapshot : null,
      biometric: isBiometricType ? biometricSnapshot : null,
      cctv: isCctvType ? cctvSnapshot : null,
      needCheck: isNeedCheckType ? needSnapshot : null,
      lastAnchor: lastAnchorRef.current,
    }),
    [
      affectedTicketNoInput,
      callerKind,
      callerName,
      callerOrg,
      biometricSnapshot,
      cctvSnapshot,
      connectivitySnapshot,
      formData,
      isBiometricType,
      isCctvType,
      isConnectivityType,
      isNeedCheckType,
      raiseFor,
      sapMultiAction,
      sapMultiLockStatus,
      sapMultiUserId,
      sapSingleConfirmed,
      sapUserMode,
      needSnapshot,
    ]
  );

  // Only what the person chose or typed counts (lib/raiseDraftRules.ts hasOwnWork). Department, Location and Contact Number are filled by the page itself, and the priority starts as "Medium", so none of them alone makes a draft: counting them saved a draft on every visit, and coming back showed "Resumed from Your Exact Last Step" over an empty form.
  const hasMeaningfulDraft = hasOwnWork({ formData, affectedTicketNoInput });

  const hasMeaningfulDraftRef = React.useRef(false);
  React.useEffect(() => {
    hasMeaningfulDraftRef.current = hasMeaningfulDraft;
  }, [hasMeaningfulDraft]);

  // Puts a server draft on the screen (first load, or the person chose "Use that version").
  const applyServerDraft = React.useCallback(
    (draft: ServerDraft) => {
      const snap = draft.snapshot;
      if (!snap || !snap.formData) return;

      lastSavedJsonRef.current = JSON.stringify(snap);
      knownUpdatedAtRef.current = newerOf(knownUpdatedAtRef.current, draft.updatedAt);
      setRaiseFor(snap.raiseFor === "other" ? "other" : "self");
      setAffectedTicketNoInput(snap.affectedTicketNoInput ?? "");
      setCallerKind(snap.callerKind === "outside" ? "outside" : "dsp");
      setCallerName(snap.callerName ?? "");
      setCallerOrg(snap.callerOrg ?? "");
      setFormData({
        incidentType: snap.formData.incidentType ?? "",
        affectedTicketNo: snap.formData.affectedTicketNo ?? "",
        priority: snap.formData.priority ?? "",
        department: snap.formData.department ?? "",
        location: (snap.formData.location ?? "").toUpperCase(),
        contactNumber: snap.formData.contactNumber ?? "",
        areaPax: snap.formData.areaPax ?? "",
        areaPaxConfirmed: snap.formData.areaPaxConfirmed === true,
        jobTitle: snap.formData.jobTitle ?? "",
        description: snap.formData.description ?? "",
      });
      setSapUserMode(snap.sapUserMode ?? "");
      setSapMultiUserId(snap.sapMultiUserId ?? "");
      setSapMultiLockStatus(snap.sapMultiLockStatus ?? "");
      setSapMultiAction(snap.sapMultiAction ?? "");
      setSapSingleConfirmed(Boolean(snap.sapSingleConfirmed));
      setRestoredConnectivityDraft(snap.connectivity ?? null);
      setConnectivitySnapshot(snap.connectivity ?? null);
      setRestoredBiometricDraft(snap.biometric ?? null);
      setBiometricSnapshot(snap.biometric ?? null);
      setRestoredCctvDraft(snap.cctv ?? null);
      setCctvSnapshot(snap.cctv ?? null);
      setRestoredNeedDraft(snap.needCheck ?? null);
      setNeedSnapshot(snap.needCheck ?? null);
      setDraftVersion((v) => v + 1);
      setResumedAt(draft.updatedAt ?? new Date().toISOString());
      setSaveState("saved");
      setSavedAt(draft.updatedAt ?? null);

      const anchor = draft.lastAnchor ?? snap.lastAnchor ?? "raise-anchor-card-1";
      lastAnchorRef.current = anchor;
      triggerSpotlight(anchor);
    },
    [triggerSpotlight]
  );

  // The five checks are separate downloads (lazyChecks.ts); I fetch them quietly once the form stands, so that choosing a type shows its check at once.
  React.useEffect(() => { preloadChecks(); }, []);

  // Hydrate saved draft once per authenticated user load
  React.useEffect(() => {
    if (!user?.id) return;
    let cancelled = false;

    fetch("/api/raise-draft", { credentials: "same-origin" })
      .then(async (res) => {
        if (!res.ok) return null;
        return (await res.json()) as { draft?: ServerDraft | null };
      })
      .then((data) => {
        if (cancelled) return;
        const draft = data?.draft;
        if (!draft?.snapshot || !draft.snapshot.formData) return;

        // A draft kept by an earlier visit that holds only what the page filled by itself is not work worth bringing back: forget it, so no "Resumed" notice appears over an empty form.
        if (!hasOwnWork({ formData: draft.snapshot.formData, affectedTicketNoInput: draft.snapshot.affectedTicketNoInput })) {
          fetch("/api/raise-draft", { method: "DELETE", credentials: "same-origin" }).catch(() => {});
          return;
        }

        applyServerDraft(draft);

        if (window.location.search.includes("resume=1")) {
          router.replace("/raise", { scroll: false });
        }
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setHasLoadedServerDraft(true);
      });

    return () => {
      cancelled = true;
    };
  }, [applyServerDraft, router, user?.id]);

  // Auto-save meaningful edits (debounced 650ms) and flush synchronously on pagehide
  React.useEffect(() => {
    if (!hasLoadedServerDraft || !user?.id || draftConflict) return;
    if (!hasMeaningfulDraft) {
      dirtyDraftPayloadRef.current = null;
      return;
    }

    const serialized = JSON.stringify(currentDraftSnapshot);
    if (serialized === lastSavedJsonRef.current) {
      dirtyDraftPayloadRef.current = null;
      // Typing that came back to what the server already has is "saved", not still waiting.
      setSaveState((state) => (state === "pending" ? "saved" : state));
      return;
    }
    setSaveState("pending");

    const payload = {
      snapshot: currentDraftSnapshot,
      lastAnchor: lastAnchorRef.current,
    };
    dirtyDraftPayloadRef.current = payload;

    if (debounceSaveTimerRef.current !== null) {
      window.clearTimeout(debounceSaveTimerRef.current);
    }

    debounceSaveTimerRef.current = window.setTimeout(() => {
      debounceSaveTimerRef.current = null;
      savesInFlightRef.current += 1;
      setSaveState("saving");
      inFlightSaveRef.current = fetch("/api/raise-draft", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify(payload),
      })
        .then(async (res) => {
          if (res.ok) {
            lastSavedJsonRef.current = serialized;
            const saved = (await res.json().catch(() => null)) as { updatedAt?: string } | null;
            knownUpdatedAtRef.current = newerOf(knownUpdatedAtRef.current, saved?.updatedAt);
            // Newer typing may already be waiting: only then is this save not "the" saved state yet.
            if (dirtyDraftPayloadRef.current === payload) {
              dirtyDraftPayloadRef.current = null;
              setSaveState("saved");
              setSavedAt(saved?.updatedAt ?? new Date().toISOString());
            }
          } else if (dirtyDraftPayloadRef.current === payload) {
            setSaveFailure("server");
            setSaveState("error");
          }
        })
        .catch(() => {
          if (dirtyDraftPayloadRef.current === payload) {
            setSaveFailure("network");
            setSaveState("error");
          }
        })
        .finally(() => {
          savesInFlightRef.current -= 1;
        });
    }, 650);

    return () => {
      if (debounceSaveTimerRef.current !== null) {
        window.clearTimeout(debounceSaveTimerRef.current);
      }
    };
  }, [
    currentDraftSnapshot,
    draftConflict,
    hasLoadedServerDraft,
    hasMeaningfulDraft,
    saveNonce,
    user?.id,
  ]);

  React.useEffect(() => {
    const flushOnPageHide = () => {
      const pending = dirtyDraftPayloadRef.current;
      if (!pending || conflictRef.current) return;
      dirtyDraftPayloadRef.current = null;
      try {
        fetch("/api/raise-draft", {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          credentials: "same-origin",
          keepalive: true,
          body: JSON.stringify(pending),
        }).catch(() => {});
      } catch {
        // Ignore network errors during unload.
      }
    };

    window.addEventListener("pagehide", flushOnPageHide);
    return () => {
      window.removeEventListener("pagehide", flushOnPageHide);
      if (spotlightClearTimerRef.current !== null) {
        window.clearTimeout(spotlightClearTimerRef.current);
      }
    };
  }, []);

  // The draft is ONE row per person, so two tabs (or two PCs) would silently overwrite each other. When this tab comes back into view, ask the server whether the draft changed elsewhere:
  // an empty screen simply adopts it; a screen with its own different work asks the person (nothing is overwritten and auto-save pauses until they choose).
  const checkForRemoteChange = React.useCallback(async () => {
    if (!user?.id || !hasLoadedServerDraft || conflictRef.current) return;
    if (
      savesInFlightRef.current > 0 ||
      dirtyDraftPayloadRef.current ||
      debounceSaveTimerRef.current !== null
    ) {
      return;
    }
    const nowMs = Date.now();
    if (nowMs - lastRemoteCheckRef.current < 2000) return;
    lastRemoteCheckRef.current = nowMs;

    try {
      const res = await fetch("/api/raise-draft", { credentials: "same-origin" });
      if (!res.ok) return;
      const data = (await res.json()) as { draft?: ServerDraft | null };
      const draft = data.draft;
      if (!draft?.snapshot?.formData || !draft.updatedAt) return;
      if (knownUpdatedAtRef.current && draft.updatedAt <= knownUpdatedAtRef.current) return;
      // A save, or the person's typing, began while the request was out: this answer is already out of date.
      if (savesInFlightRef.current > 0 || dirtyDraftPayloadRef.current || debounceSaveTimerRef.current !== null) return;

      if (JSON.stringify(draft.snapshot) === lastSavedJsonRef.current) {
        knownUpdatedAtRef.current = newerOf(knownUpdatedAtRef.current, draft.updatedAt);
        return;
      }
      if (!hasMeaningfulDraftRef.current) {
        applyServerDraft(draft);
        return;
      }
      conflictRef.current = true;
      setDraftConflict(draft);
    } catch {
      // Offline or the server is busy: the next focus asks again.
    }
  }, [applyServerDraft, hasLoadedServerDraft, user?.id]);

  React.useEffect(() => {
    const onVisible = () => {
      if (document.visibilityState === "visible") void checkForRemoteChange();
    };
    const onFocus = () => void checkForRemoteChange();
    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener("focus", onFocus);
    return () => {
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener("focus", onFocus);
    };
  }, [checkForRemoteChange]);

  const keepThisScreenDraft = React.useCallback(() => {
    const remote = draftConflict;
    knownUpdatedAtRef.current = newerOf(knownUpdatedAtRef.current, remote?.updatedAt);
    lastSavedJsonRef.current = ""; // so the next auto-save writes what is on this screen
    conflictRef.current = false;
    setDraftConflict(null);
    setSaveNonce((n) => n + 1);
  }, [draftConflict]);

  const adoptOtherDraft = React.useCallback(() => {
    const remote = draftConflict;
    conflictRef.current = false;
    setDraftConflict(null);
    if (remote) applyServerDraft(remote);
  }, [applyServerDraft, draftConflict]);

  const retrySave = React.useCallback(() => {
    lastSavedJsonRef.current = ""; // so the next auto-save really sends what is on this screen
    setSaveState("pending");
    setSaveNonce((n) => n + 1);
  }, []);

  // A save that failed because the network was down is tried again the moment the network is back (not only at the next keystroke).
  React.useEffect(() => {
    const onOnline = () => {
      if (saveStateRef.current === "error") retrySave();
    };
    window.addEventListener("online", onOnline);
    return () => window.removeEventListener("online", onOnline);
  }, [retrySave]);

  const handlePrepareForRestart = React.useCallback(
    async (anchorId: string) => {
      if (!user?.id) return;
      lastAnchorRef.current = anchorId;
      if (debounceSaveTimerRef.current !== null) {
        window.clearTimeout(debounceSaveTimerRef.current);
        debounceSaveTimerRef.current = null;
      }

      const snapshotToSave: RaiseDraftSnapshot = {
        ...currentDraftSnapshot,
        lastAnchor: anchorId,
      };

      setRestartArming(true);
      try {
        const res = await fetch("/api/raise-draft", {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          credentials: "same-origin",
          body: JSON.stringify({
            snapshot: snapshotToSave,
            lastAnchor: anchorId,
            issueRestartPass: true,
          }),
        });
        if (res.ok) {
          lastSavedJsonRef.current = JSON.stringify(snapshotToSave);
          dirtyDraftPayloadRef.current = null;
          const saved = (await res.json().catch(() => null)) as { updatedAt?: string } | null;
          knownUpdatedAtRef.current = newerOf(knownUpdatedAtRef.current, saved?.updatedAt);
          // Pressing "Prepare" is a deliberate save of what is on this screen: it settles any pending difference.
          conflictRef.current = false;
          setDraftConflict(null);
          setSaveState("saved");
          setSavedAt(saved?.updatedAt ?? new Date().toISOString());
          setRestartArmed(true);
        } else {
          setSaveFailure("server");
          setSaveState("error");
        }
      } catch {
        setSaveFailure("network");
        setSaveState("error");
      } finally {
        setRestartArming(false);
      }
    },
    [currentDraftSnapshot, user?.id]
  );

  const handleConnectivityDraftChange = React.useCallback(
    (snapshot: ConnectivityDraftSnapshot, anchorId: string) => {
      setConnectivitySnapshot(snapshot);
      setRestartArmed(false);
      lastAnchorRef.current = anchorId;
    },
    []
  );

  const handleBiometricDraftChange = React.useCallback(
    (snapshot: BiometricDraftSnapshot, anchorId: string) => {
      setBiometricSnapshot(snapshot);
      setRestartArmed(false);
      lastAnchorRef.current = anchorId;
    },
    []
  );

  const handleCctvDraftChange = React.useCallback(
    (snapshot: CctvDraftSnapshot, anchorId: string) => {
      setCctvSnapshot(snapshot);
      setRestartArmed(false);
      lastAnchorRef.current = anchorId;
    },
    []
  );

  const handleNeedDraftChange = React.useCallback(
    (snapshot: CheckDraftSnapshot, anchorId: string) => {
      setNeedSnapshot(snapshot);
      setRestartArmed(false);
      lastAnchorRef.current = anchorId;
    },
    []
  );

  const handleReset = () => {
    if (debounceSaveTimerRef.current !== null) {
      window.clearTimeout(debounceSaveTimerRef.current);
      debounceSaveTimerRef.current = null;
    }
    dirtyDraftPayloadRef.current = null;
    lastSavedJsonRef.current = "";
    knownUpdatedAtRef.current = null;
    conflictRef.current = false;
    setDraftConflict(null);
    lastAnchorRef.current = "raise-anchor-card-1";

    contactTouchedRef.current = false;
    locationTouchedRef.current = false;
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
    setConnectivityTriage({
      isReadyToProceed: false,
      resolvedByUser: false,
      summaryLines: [],
    });
    setBiometricTriage({
      isReadyToProceed: false,
      resolvedByUser: false,
      summaryLines: [],
    });
    setCctvTriage({
      isReadyToProceed: false,
      resolvedByUser: false,
      summaryLines: [],
    });
    setNeedTriage({
      isReadyToProceed: false,
      resolvedByUser: false,
      summaryLines: [],
    });
    setNeedSnapshot(null);
    setRestoredNeedDraft(null);
    setConnectivitySnapshot(null);
    setBiometricSnapshot(null);
    setCctvSnapshot(null);
    setRestoredConnectivityDraft(null);
    setRestoredBiometricDraft(null);
    setRestoredCctvDraft(null);
    setResumedAt(null);
    setRestartArmed(false);
    setAffectedTicketNoInput("");
    setCallerKind("dsp");
    setCallerName("");
    setCallerOrg("");
    setErrors({});

    // The draft kept on the server is deleted (after any save still on its way has landed), so nothing the person selected is kept and the next sign-in does not bring him back here.
    void (inFlightSaveRef.current ?? Promise.resolve())
      .catch(() => {})
      .then(() =>
        fetch("/api/raise-draft", {
          method: "DELETE",
          credentials: "same-origin",
        })
      )
      .catch(() => {});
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
      (outsideOn ? !callerProblem(callerName, callerOrg) : Boolean(foundUser) && !isLookingUp && !lookupError)) &&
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
      (!isConnectivityType || connectivityTriage.isReadyToProceed) &&
      (!isBiometricType || biometricTriage.isReadyToProceed) &&
      (!isCctvType || cctvTriage.isReadyToProceed) &&
      (!isNeedCheckType || needTriage.isReadyToProceed) &&
      formData.priority.trim() &&
      (departmentPlan.kind === "none" || formData.department.trim()) &&
      formData.location.trim()
  );

  const isCard2Unlocked = isCard1Valid;

  const isCard2Valid = Boolean(
    isCard2Unlocked &&
      formData.jobTitle.trim() &&
      formData.jobTitle.trim().length <= JOB_TITLE_MAX &&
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
      ) &&
      !areaPaxProblem(isExecutive, formData.areaPax, formData.areaPaxConfirmed)
  );

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isSubmitting) return; // already on its way (Enter pressed again, say)
    // The checks and the payload are the pure rules of lib/raise-submit.ts.
    const { errors: found, ready } = submitProblems({
      formData,
      ctx: validationCtx,
      isExecutive,
      forOtherByAdmin: isAdmin && raiseFor === "other",
      affectedTicketNoInput,
      outsideCaller,
      isSapIncidentType,
      sapUserMode,
      sapSingleConfirmed,
      sapMultiUserId,
      isCheckingSapId,
      sapIdBlockedByDirectory,
      sapMultiLockStatus,
      sapMultiAction,
      isConnectivityType,
      connectivityReady: connectivityTriage.isReadyToProceed,
      isBiometricType,
      biometricReady: biometricTriage.isReadyToProceed,
      isCctvType,
      cctvReady: cctvTriage.isReadyToProceed,
      isNeedCheckType,
      needCheckReady: needTriage.isReadyToProceed,
      isCard2Unlocked,
      isCard3Unlocked,
    });
    setErrors(found);
    if (!ready) return;
    onSubmit(
      buildPayload({
        formData,
        isExecutive,
        paxHere,
        paxTickedFor,
        isSapIncidentType,
        sapUserMode,
        sapMultiUserId,
        sapMultiLockStatus,
        sapMultiAction,
        userSailPNo: user?.sailPNo,
        isConnectivityType,
        connectivitySummaryLines: connectivityTriage.summaryLines,
        isBiometricType,
        biometricSummaryLines: biometricTriage.summaryLines,
        isCctvType,
        cctvSummaryLines: cctvTriage.summaryLines,
        isNeedCheckType,
        needCheckSummaryLines: needTriage.summaryLines,
        affectedUserId: isAdmin && raiseFor === "other" && !outsideOn && foundUser ? foundUser.id : undefined,
        outsideCaller,
      }),
      images,
    );
  };

  const selectedDeptName = React.useMemo(() => {
    // a caller who is not a DSP employee has no department, so I show who they are on that line
    if (departmentPlan.kind === "none") return subject.known ? (subject.name ?? "") : "";
    if (!formData.department || !departmentsData) return "";
    return (
      citName(departmentsData.find((d) => d.id === formData.department)?.name)
    );
  }, [departmentsData, formData.department, departmentPlan, subject]);

  const checklistItems = React.useMemo<ChecklistItem[]>(
    () =>
      buildChecklist({
        formData,
        ctx: validationCtx,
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
        isConnectivityType,
        connectivityReady: connectivityTriage.isReadyToProceed,
        isBiometricType,
        biometricReady: biometricTriage.isReadyToProceed,
        isCctvType,
        cctvReady: cctvTriage.isReadyToProceed,
        isNeedCheckType,
        needCheckLabel: isSapGuiType ? "SAP GUI Installation Check" : isEpmsType ? "EPMS Password Check" : "SRM Portal Check",
        needCheckReady: needTriage.isReadyToProceed,
        forOtherByAdmin: isAdmin && raiseFor === "other",
        affectedFound: outsideOn ? !callerProblem(callerName, callerOrg) : Boolean(foundUser),
        outsideCaller: outsideOn,
      }),
    [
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
      isConnectivityType,
      connectivityTriage.isReadyToProceed,
      isBiometricType,
      biometricTriage.isReadyToProceed,
      isCctvType,
      cctvTriage.isReadyToProceed,
      isNeedCheckType,
      isEpmsType,
      isSapGuiType,
      needTriage.isReadyToProceed,
      isAdmin,
      raiseFor,
      foundUser,
      outsideOn,
      callerName,
      callerOrg,
    ],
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
        label: citName(dept.name),
      })),
    [departmentsData]
  );

  // What the "your work is saved" notices (components/raise/resume) read: handed down by context, so the troubleshooters pass nothing.
  const resumeContextValue = React.useMemo<ResumeContextValue>(
    () => ({
      saveState,
      saveFailure,
      savedAt,
      passArming: restartArming,
      passArmed: restartArmed,
      armPass: handlePrepareForRestart,
      retrySave,
    }),
    [handlePrepareForRestart, restartArmed, restartArming, retrySave, saveFailure, saveState, savedAt]
  );


  return (
    <ResumeProvider value={resumeContextValue}>
      <form
        onSubmit={handleSubmit}
        noValidate
        className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12"
      >
        {/* Left 8-col Guided Composer */}
        <div className="space-y-5 lg:col-span-8">
          {draftConflict && (
            <div
              role="alert"
              className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-rose-500/45 bg-rose-500/10 px-4 py-3 text-[0.8125rem] shadow-sm dark:border-rose-400/35"
            >
              <div>
                <p className="font-bold text-ink">
                  This draft was changed in another tab or on another PC
                </p>
                <p className="mt-0.5 text-[0.75rem] text-ink-soft">
                  Saved there at{" "}
                  {draftConflict.updatedAt
                    ? new Date(draftConflict.updatedAt).toLocaleTimeString([], {
                        hour: "2-digit",
                        minute: "2-digit",
                      })
                    : "an earlier time"}
                  . Auto-save is paused until you choose which version to keep.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  size="sm"
                  variant="primary"
                  onClick={adoptOtherDraft}
                  className="text-[0.75rem]"
                >
                  Use that version
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={keepThisScreenDraft}
                  className="text-[0.75rem]"
                >
                  Keep this screen
                </Button>
              </div>
            </div>
          )}

          {resumedAt && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-500/45 bg-linear-to-r from-amber-500/15 via-sky-500/10 to-emerald-500/10 px-4 py-3 text-[0.8125rem] shadow-sm dark:border-amber-400/35">
              <div className="flex items-start gap-2.5">
                <BookmarkCheck className="mt-0.5 size-4.5 shrink-0 text-amber-600 dark:text-amber-300" />
                <div>
                  <p className="font-bold text-ink">
                    Resumed from Your Exact Last Step
                  </p>
                  <p className="mt-0.5 text-[0.75rem] text-ink-soft">
                    All previous selections were restored (saved{" "}
                    {new Date(resumedAt).toLocaleTimeString([], {
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                    ). Your last active section is highlighted below.
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  onClick={() => triggerSpotlight(lastAnchorRef.current)}
                  className="text-[0.75rem]"
                >
                  Locate Step
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={handleReset}
                  className="gap-1.5 text-[0.75rem]"
                >
                  <Trash2 className="size-3.5" />
                  Start Fresh
                </Button>
              </div>
            </div>
          )}

          {/* Card 1: Incident & Location */}
          <section id="raise-anchor-card-1" className={panelGlassClass}>
            <span
              aria-hidden
              className="pointer-events-none absolute inset-x-8 -top-px h-px bg-linear-to-r from-transparent via-sky-400/75 to-transparent"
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
                  <h2 className="bg-linear-to-r from-sky-700 via-blue-600 to-cyan-600 bg-clip-text font-heading text-[1.1875rem] font-extrabold leading-tight tracking-[-0.015em] text-transparent dark:from-sky-300 dark:via-cyan-200 dark:to-blue-300">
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
                  <SlideSwitch<"self" | "other">
                    ariaLabel="Raise incident scope"
                    tone="amber"
                    size="sm"
                    value={raiseFor}
                    onChange={setRaiseFor}
                    options={[
                      { value: "self", label: "For Myself", icon: <UserCheck className="size-3.5" /> },
                      {
                        value: "other",
                        label: "Another User",
                        icon: <UserPlus className="size-3.5" />,
                        disabled: Boolean(isSapIncidentType && sapUserMode !== "multi"),
                      },
                    ]}
                  />
                )}
              </div>
            </div>

            <div className="relative mt-5 space-y-5">
              {isAdmin && raiseFor === "other" && (
                <div className="space-y-4 rounded-2xl border border-primary-500/25 bg-primary-500/5 p-4 dark:border-sky-400/25 dark:bg-sky-950/35">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <p className="text-sm font-semibold text-ink">Who is the caller?</p>
                    <SlideSwitch<"dsp" | "outside">
                      ariaLabel="Who is the caller"
                      tone="primary"
                      size="sm"
                      value={callerKind}
                      onChange={setCallerKind}
                      options={[
                        { value: "dsp", label: "DSP Employee", icon: <UserRound className="size-3.5" /> },
                        { value: "outside", label: "Not a DSP Employee", icon: <UsersRound className="size-3.5" /> },
                      ]}
                    />
                  </div>
                  {callerKind === "dsp" ? (
                    <TicketNoInput
                      label="Affected Employee's 6-Digit Ticket No."
                      name="affectedTicketNoInput"
                      required
                      placeholder="Enter 6-digit ticket number"
                      value={affectedTicketNoInput}
                      onChange={setAffectedTicketNoInput}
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
                  ) : (
                    <div className="space-y-3">
                      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                        <Input
                          label="Caller's Name"
                          name="callerName"
                          required
                          autoComplete="off"
                          maxLength={CALLER_NAME_MAX}
                          className="uppercase"
                          placeholder="Name of the person on the call"
                          value={callerName}
                          onChange={(e) => setCallerName(e.target.value)}
                          error={errors.callerName && callerName.trim() ? errors.callerName : undefined}
                          icon={<UserRound className="size-4" />}
                        />
                        <Input
                          label="Organisation / Unit"
                          name="callerOrg"
                          required
                          autoComplete="off"
                          maxLength={CALLER_ORG_MAX}
                          className="uppercase"
                          placeholder="For example CISF"
                          value={callerOrg}
                          onChange={(e) => setCallerOrg(e.target.value)}
                          icon={<UsersRound className="size-4" />}
                        />
                      </div>
                      <ChoiceChips
                        label="Organisation of the caller"
                        value={cleanCallerPart(callerOrg)}
                        options={CALLER_ORGANISATIONS.map((o) => ({ value: o.toUpperCase(), label: o }))}
                        onChange={setCallerOrg}
                        allowClear
                        clearValue=""
                      />
                      <p className="text-[0.75rem] leading-snug text-ink-soft">
                        {errors.callerName && !callerName.trim()
                          ? <span className="font-semibold text-red-600 dark:text-red-400">{errors.callerName}</span>
                          : callerProblem(callerName, callerOrg) ?? "Good. This is kept with the incident as the caller. The department, contact number and location below are the caller's place."}
                      </p>
                    </div>
                  )}
                </div>
              )}

              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <div>
                  <Select
                    label="Incident Type"
                    required
                    disabled={isLoadingTypes || lockedForOtherTicket}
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
                          disabled={lockedForOtherTicket}
                          onClick={() => handleFieldChange("priority", p.value)}
                          title={p.hint}
                          className={cn(
                            "press flex h-12 cursor-pointer items-center justify-center gap-2 rounded-2xl border px-3 text-[0.875rem] font-bold transition disabled:cursor-not-allowed disabled:opacity-45",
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
                <div id="raise-anchor-sap-password">
                  <SapPasswordTriageSection
                  userName={user?.name}
                  userSailPNo={user?.sailPNo}
                  sapUserMode={sapUserMode}
                  sapMultiUserId={sapMultiUserId}
                  isCheckingSapId={isCheckingSapId}
                  sapIdBlockedByDirectory={sapIdBlockedByDirectory}
                  sapIdVerifiedSafe={sapIdVerifiedSafe}
                  sapMultiLockStatus={sapMultiLockStatus}
                  sapMultiAction={sapMultiAction}
                  sapSingleConfirmed={sapSingleConfirmed}
                  errors={errors}
                  onSelectMode={(mode) => {
                    setSapUserMode(mode);
                    if (mode === "single") {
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
                    } else {
                      setSapSingleConfirmed(false);
                      setErrors((prev) => ({
                        ...prev,
                        sapSingleConfirmed: "",
                        sapUserMode: "",
                        incidentType: "",
                      }));
                    }
                  }}
                  onMultiUserIdChange={(val) => {
                    setSapMultiUserId(val);
                    setSapIdBlockedByDirectory(false);
                    setSapIdVerifiedSafe(false);
                    if (errors.sapMultiUserId) {
                      setErrors((prev) => ({ ...prev, sapMultiUserId: "" }));
                    }
                  }}
                  onMultiUserIdBlur={(val) => handleBlur("sapMultiUserId", val)}
                  onSelectLockStatus={(status) => {
                    setSapMultiLockStatus(status);
                    if (status === "not_locked") {
                      setSapMultiAction("");
                    }
                    setErrors((prev) => ({
                      ...prev,
                      sapMultiLockStatus: "",
                      ...(status === "not_locked" ? { sapMultiAction: "" } : {}),
                    }));
                  }}
                  onSelectMultiAction={(action) => {
                    setSapMultiAction(action);
                    setErrors((prev) => ({ ...prev, sapMultiAction: "" }));
                  }}
                  onToggleSingleConfirmed={(checked) => {
                    setSapSingleConfirmed(checked);
                    if (errors.sapSingleConfirmed) {
                      setErrors((prev) => ({ ...prev, sapSingleConfirmed: "" }));
                    }
                  }}
                />
                </div>
              )}

              {isConnectivityType && (
                <div className="space-y-2">
                  <NetworkTroubleshooter
                    selectedIncidentType={formData.incidentType}
                    availableIncidentTypes={incidentTypesData ?? []}
                    onSwitchIncidentType={(nextTypeName) =>
                      handleFieldChange("incidentType", nextTypeName)
                    }
                    onResetForm={handleReset}
                    onStateChange={handleConnectivityStateChange}
                    initialDraft={restoredConnectivityDraft}
                    draftVersion={draftVersion}
                    onDraftChange={handleConnectivityDraftChange}
                    onBehalfOf={onBehalfOf}
                    isAdmin={isAdmin}
                  />
                  {errors.connectivityCheck && (
                    <p className="text-[0.75rem] font-semibold text-red-600 dark:text-red-400">
                      {errors.connectivityCheck}
                    </p>
                  )}
                </div>
              )}

              {isBiometricType && (
                <div className="space-y-2">
                  <BiometricTroubleshooter
                    currentUserName={user?.name}
                    currentUserTicketNo={user?.ticketNo}
                    onResetForm={handleReset}
                    onStateChange={handleBiometricStateChange}
                    initialDraft={restoredBiometricDraft}
                    draftVersion={draftVersion}
                    onDraftChange={handleBiometricDraftChange}
                    onBehalfOf={onBehalfOf}
                    isAdmin={isAdmin}
                  />
                  {errors.biometricCheck && (
                    <p className="text-[0.75rem] font-semibold text-red-600 dark:text-red-400">
                      {errors.biometricCheck}
                    </p>
                  )}
                </div>
              )}

              {isCctvType && (
                <div className="space-y-2">
                  <CctvTroubleshooter
                    onStateChange={handleCctvStateChange}
                    initialDraft={restoredCctvDraft}
                    draftVersion={draftVersion}
                    onDraftChange={handleCctvDraftChange}
                  />
                  {errors.cctvCheck && (
                    <p className="text-[0.75rem] font-semibold text-red-600 dark:text-red-400">
                      {errors.cctvCheck}
                    </p>
                  )}
                </div>
              )}

              {isNeedCheckType && (
                <div className="space-y-2">
                  {isSapGuiType ? (
                    <SapGuiInstallTroubleshooter
                      onResetForm={handleReset}
                      onStateChange={handleNeedStateChange}
                      initialDraft={restoredSapGuiAnswers}
                      draftVersion={draftVersion}
                      onDraftChange={handleNeedDraftChange}
                      isAdmin={isAdmin}
                    />
                  ) : isEpmsType ? (
                    <EpmsTroubleshooter
                      onResetForm={handleReset}
                      onStateChange={handleNeedStateChange}
                      initialDraft={restoredNeedAnswer}
                      draftVersion={draftVersion}
                      onDraftChange={handleNeedDraftChange}
                    />
                  ) : (
                    <SrmTroubleshooter
                      onResetForm={handleReset}
                      onStateChange={handleNeedStateChange}
                      initialDraft={restoredNeedAnswer}
                      draftVersion={draftVersion}
                      onDraftChange={handleNeedDraftChange}
                    />
                  )}
                  {errors.needCheck && (
                    <p className="text-[0.75rem] font-semibold text-red-600 dark:text-red-400">
                      {errors.needCheck}
                    </p>
                  )}
                </div>
              )}

              {isEssPasswordType && (
                <div className="rounded-2xl border border-amber-500/25 bg-amber-500/5 p-4 dark:border-amber-400/25 dark:bg-amber-950/20">
                  <TicketNoInput
                    label="Affected Employee's Ticket No."
                    name="affectedTicketNo"
                    required
                    placeholder="Enter 6-digit ticket number"
                    value={formData.affectedTicketNo}
                    onChange={(t) => handleFieldChange("affectedTicketNo", t)}
                    onBlur={(e) =>
                      handleBlur("affectedTicketNo", e.target.value)
                    }
                    error={errors.affectedTicketNo || essAffectedLookup.error}
                    helperText={essAffectedLookup.found ? `Verified employee: ${essAffectedLookup.found.name}` : "Enter the 6-digit ticket number of the colleague needing an ESS password reset."}
                    icon={<UserRound className="size-4" />}
                    endAdornment={essAffectedLookup.loading ? <Loader2 className="size-4 animate-spin text-primary-500" /> : essAffectedLookup.found ? <CheckCircle2 className="size-4 text-emerald-500" /> : null}
                  />
                </div>
              )}

              <OnBehalfNote subject={subject} />

              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                {departmentPlan.kind !== "none" && <DepartmentField plan={departmentPlan} value={formData.department} options={departmentOptions} error={errors.department} onChange={(id) => handleFieldChange("department", id)} />}

                <SuggestInput
                  label="Location"
                  name="location"
                  required
                  disabled={lockedForTicket}
                  placeholder="e.g. SMS-II Control Room / Room 204"
                  value={formData.location}
                  onChange={(e) => handleFieldChange("location", capitalsInPlace(e.target))}
                  onBlur={(e) => handleBlur("location", e.target.value)}
                  error={errors.location}
                  icon={<MapPin className="size-4" />}
                  suggestions={placeSuggestion.choices}
                  onPick={(p) => handleFieldChange("location", p)}
                  suggestionsLabel="Places you used before"
                />
              </div>
            </div>
          </section>

          {/* Card 2: Title & Description */}
          <section
            id="raise-anchor-card-2"
            className={cn(
              panelGlassClass,
              "transition-opacity duration-200",
              !isCard2Unlocked && "opacity-75"
            )}
          >
            <span
              aria-hidden
              className="pointer-events-none absolute inset-x-8 -top-px h-px bg-linear-to-r from-transparent via-violet-400/75 to-transparent"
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
                  <h2 className="bg-linear-to-r from-violet-700 via-purple-600 to-fuchsia-600 bg-clip-text font-heading text-[1.1875rem] font-extrabold leading-tight tracking-[-0.015em] text-transparent dark:from-violet-300 dark:via-purple-200 dark:to-fuchsia-300">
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
                            an email. Provide a concise, clear summary (max {JOB_TITLE_MAX}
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
                      formData.jobTitle.length >= JOB_TITLE_MAX - 3
                        ? "bg-amber-500/15 text-amber-700 dark:text-amber-300"
                        : "bg-sky-500/12 text-ink-soft"
                    )}
                  >
                    {formData.jobTitle.length} / {JOB_TITLE_MAX}
                  </span>
                </div>
                <Input
                  id="raise-job-title"
                  name="jobTitle"
                  required
                  maxLength={JOB_TITLE_MAX}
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

              <ImageAttachments images={images} onChange={setImages} />
            </fieldset>
          </section>

          {/* Card 3: Contact & Submit */}
          <section
            id="raise-anchor-card-3"
            className={cn(
              panelGlassClass,
              "transition-opacity duration-200",
              !isCard3Unlocked && "opacity-75"
            )}
          >
            <span
              aria-hidden
              className="pointer-events-none absolute inset-x-8 -top-px h-px bg-linear-to-r from-transparent via-teal-400/75 to-transparent"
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
                  <h2 className="bg-linear-to-r from-teal-700 via-emerald-600 to-cyan-600 bg-clip-text font-heading text-[1.1875rem] font-extrabold leading-tight tracking-[-0.015em] text-transparent dark:from-teal-300 dark:via-emerald-200 dark:to-cyan-300">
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
                            PAX No. starting with 4 (e.g. <code>4xxxx</code>), or
                            any relevant executive&apos;s 10-digit CUG mobile
                            number.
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
                <SuggestInput
                  id="raise-contact"
                  name="contactNumber"
                  required
                  maxLength={10}
                  placeholder={isExecutive ? "10 digit CUG (943479xxxx)" : "5 digit PAX (4xxxx) OR executive CUG"}
                  value={formData.contactNumber}
                  onChange={(e) =>
                    handleFieldChange("contactNumber", e.target.value)
                  }
                  onBlur={(e) => handleBlur("contactNumber", e.target.value)}
                  error={errors.contactNumber}
                  icon={<Phone className="size-4" />}
                  suggestions={paxPlan.choices}
                  onPick={(p) => handleFieldChange("contactNumber", p)}
                  suggestionsLabel="PAX numbers used at this location"
                />
                {!outsideOn && askListedTick(isExecutive, formData.contactNumber, formData.location, paxHere) && (
                  <PaxListedTick checked={paxTickedFor === formData.contactNumber.trim()} onChange={(c) => setPaxTickedFor(c ? formData.contactNumber.trim() : "")} />
                )}
                {isExecutive && (
                  <AreaPaxField
                    value={formData.areaPax}
                    confirmed={formData.areaPaxConfirmed}
                    onValue={(v) => {
                      setFormData((prev) => ({ ...prev, areaPax: v, areaPaxConfirmed: v.trim() ? prev.areaPaxConfirmed : false }));
                      setErrors((prev) => (prev.areaPax ? { ...prev, areaPax: "" } : prev));
                    }}
                    onConfirmed={(c) => {
                      setFormData((prev) => ({ ...prev, areaPaxConfirmed: c }));
                      setErrors((prev) => (prev.areaPax ? { ...prev, areaPax: "" } : prev));
                    }}
                    suggestions={paxHere}
                    error={errors.areaPax}
                  />
                )}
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
                  className="min-w-50 gap-2 shadow-[0_0.75rem_2rem_-0.5rem_rgb(2_132_199/0.75)]"
                >
                  <Send className="size-4" />
                  {isSubmitting ? "Submitting..." : "Submit Incident"}
                </Button>
              </div>
            </div>

            {!isAdmin && (
              <div className="relative mt-5">
                <FollowUpNote />
              </div>
            )}
          </section>
        </div>

        <RaiseSidebarSummary
          userName={user?.name}
          userTicketNo={user?.ticketNo}
          userDepartment={citName(user?.department)}
          isExecutive={isExecutive}
          isAdmin={isAdmin}
          raiseFor={raiseFor}
          foundUser={foundUser}
          checklistItems={checklistItems}
          formData={formData}
          selectedDeptName={selectedDeptName}
        />
      </form>
    </ResumeProvider>
  );
}
