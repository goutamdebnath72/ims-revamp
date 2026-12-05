"use client";

import { jsonFetcher } from "@/lib/fetcher";
import * as React from "react";
import { useParams } from "next/navigation";
import { useSession } from "next-auth/react";
import useSWR from "swr";
import { NotificationContext } from "@/context/NotificationContext";
import { useLoading } from "@/context/LoadingContext";
import IncidentHeader from "@/components/IncidentHeader";
import IncidentDetailsCard from "@/components/IncidentDetailsCard";
import IncidentAuditTrail, {
  type IncidentAuditTrailHandle,
} from "@/components/IncidentAuditTrail";
import IncidentActionForm, {
  type ActionUpdatePayload,
} from "@/components/IncidentActionForm";
import ResolutionDialog, {
  type ResolutionConfirmPayload,
} from "@/components/ResolutionDialog";
import ResetPasswordModal from "@/components/ResetPasswordModal";
import SapPasswordResetModal from "@/components/SapPasswordResetModal";
import DescriptionModal from "@/components/DescriptionModal";
import TelecomReferralModal from "@/components/TelecomReferralModal";
import EtlReferralModal, {
  type ReferralSubmitPayload,
} from "@/components/EtlReferralModal";
import { Box, Stack, Typography, Alert, Paper, Tabs, Tab } from "@mui/material";
import {
  INCIDENT_STATUS,
  USER_ROLES,
  AUDIT_ACTIONS,
  INCIDENT_TYPES,
  DIALOG_CONTEXTS,
  RESOLUTION_ACTIONS,
  TEAMS,
} from "@/lib/constants";
import type {
  AuditEntryDTO,
  IncidentDTO,
  IncidentTypeDTO,
} from "@/lib/types";

interface IncidentPatchPayload {
  action?: string;
  comment?: string;
  newType?: string | null;
  newPriority?: string | null;
  status?: string;
  assignedTeam?: string;
  telecomTasks?: string[];
  etlTasks?: string[];
  rating?: number | null;
  closingReason?: string | null;
}

const fetcher = jsonFetcher;

const updateIncidentAPI = async (
  id: string,
  data: IncidentPatchPayload
): Promise<IncidentDTO> => {
  const response = await fetch(`/api/incidents/${id}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.message || "Failed to update incident");
  }
  return response.json();
};

const editCommentAPI = async (
  id: string,
  entryId: string,
  newComment: string
): Promise<IncidentDTO> => {
  const response = await fetch(`/api/incidents/${id}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      action: AUDIT_ACTIONS.EDIT_COMMENT,
      entryId,
      newComment,
    }),
  });
  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.message || "Failed to edit comment");
  }
  return response.json();
};

interface TabPanelProps {
  children?: React.ReactNode;
  value: number;
  index: number;
}

function TabPanel(props: TabPanelProps) {
  const { children, value, index, ...other } = props;
  return (
    <div
      role="tabpanel"
      hidden={value !== index}
      id={`incident-tabpanel-${index}`}
      aria-labelledby={`incident-tab-${index}`}
      {...other}
    >
      {value === index && <Box>{children}</Box>}
    </div>
  );
}

export default function IncidentDetailsPage() {
  const params = useParams<{ id: string }>();
  const { showNotification } = React.useContext(NotificationContext);
  const { setIsLoading } = useLoading();
  const { data: session } = useSession();
  const user = session?.user;
  const [activeTab, setActiveTab] = React.useState(0);

  const {
    data: incidentData,
    error,
    isLoading: isSWR_Loading,
    mutate,
  } = useSWR<IncidentDTO>(
    params.id ? `/api/incidents/${params.id}` : null,
    fetcher,
    {
      refreshInterval:
        user?.role === "admin" || user?.role === "sys_admin" ? 15000 : 0,
      revalidateOnFocus: !(
        user?.role === "admin" || user?.role === "sys_admin"
      ),
    }
  );
  React.useEffect(() => {
    setIsLoading(isSWR_Loading);
  }, [isSWR_Loading, setIsLoading]);

  const [isDialogOpen, setDialogOpen] = React.useState(false);
  const [isResetModalOpen, setIsResetModalOpen] = React.useState(false);
  const [isSapResetModalOpen, setIsSapResetModalOpen] = React.useState(false);
  const [isOptimisticallyResolved, setOptimisticallyResolved] =
    React.useState(false);
  const [isDescriptionModalOpen, setDescriptionModalOpen] =
    React.useState(false);
  const [dialogContext, setDialogContext] = React.useState("");
  const [isTelecomReferralModalOpen, setTelecomReferralModalOpen] =
    React.useState(false);
  const auditTrailRef = React.useRef<IncidentAuditTrailHandle | null>(null);
  const [isEtlReferralModalOpen, setEtlReferralModalOpen] =
    React.useState(false);
  React.useEffect(() => {
    setTimeout(() => {
      auditTrailRef.current?.scrollToBottom();
    }, 0);
  }, [incidentData?.auditTrail?.length]);
  const handleTabChange = (
    _event: React.SyntheticEvent,
    newValue: number
  ) => {
    setActiveTab(newValue);
  };

  if (isSWR_Loading) {
    return null;
  }

  if (error) {
    return (
      <Alert severity="error" sx={{ m: 4 }}>
        Failed to load incident details.
      </Alert>
    );
  }
  if (!incidentData) {
    return (
      <Box sx={{ textAlign: "center", mt: 10 }}>
        <Typography variant="h4" color="error">
          Incident Not Found
        </Typography>
        <Typography>
          The incident with ID &quot;{params.id}&quot; could not be found.
        </Typography>
      </Box>
    );
  }

  const incident = incidentData;
  const isAdmin =
    user?.role === USER_ROLES.ADMIN || user?.role === USER_ROLES.SYS_ADMIN;
  const isRequestor = user?.ticketNo === incident?.requestor?.ticketNo;
  const isTelecomUser = user?.role === USER_ROLES.TELECOM_USER;
  const isEtlUser = user?.role === USER_ROLES.ETL;
  const isAssignedTelecomUser =
    user?.department === TEAMS.TELECOM &&
    incident?.assignedTeam === TEAMS.TELECOM;
  const isNetworkAMC =
    user?.role === USER_ROLES.NETWORK_AMC &&
    incident.incidentType?.name?.toLowerCase() ===
      INCIDENT_TYPES.NETWORK?.toLowerCase();
  const isBiometricAMC =
    user?.role === USER_ROLES.BIOMETRIC_AMC &&
    incident.incidentType?.name?.toLowerCase() === "BIOMETRIC".toLowerCase();
  const isAssignedAMC =
    (isNetworkAMC || isBiometricAMC) &&
    incident.status?.toLowerCase() !== INCIDENT_STATUS.NEW?.toLowerCase();
  const showActionArea =
    isAdmin ||
    isRequestor ||
    isAssignedTelecomUser ||
    isAssignedAMC ||
    isTelecomUser ||
    isEtlUser;
  const isResolved =
    incident.status === INCIDENT_STATUS.RESOLVED ||
    incident.status === INCIDENT_STATUS.CLOSED ||
    isOptimisticallyResolved;
  const hasBeenReset =
    incident.auditTrail?.some(
      (entry) =>
        entry.action === AUDIT_ACTIONS.PASSWORD_RESET ||
        entry.action === "SAP Password Reset"
    ) ?? false;
  const showResetButton =
    isAdmin &&
    !isResolved &&
    incident?.incidentType?.name?.toLowerCase() ===
      INCIDENT_TYPES.ESS_PASSWORD.toLowerCase() &&
    incident?.status !== INCIDENT_STATUS.NEW &&
    !hasBeenReset;
  const showSapResetButton =
    isAdmin &&
    !isResolved &&
    Boolean(
      incident?.incidentType?.name?.toLowerCase().includes("sap password")
    ) &&
    incident?.status !== INCIDENT_STATUS.NEW &&
    !hasBeenReset;

  const canUserConfirm =
    isRequestor && incident.status === INCIDENT_STATUS.RESOLVED;

  const canUserClose =
    isRequestor &&
    !canUserConfirm &&
    incident.status === INCIDENT_STATUS.PROCESSED;

  const wasReopened =
    incident.auditTrail?.some(
      (entry) => entry.action === RESOLUTION_ACTIONS.RE_OPEN
    ) ?? false;

  const isDisabled =
    isRequestor &&
    !isAdmin &&
    (incident.status === INCIDENT_STATUS.NEW ||
      (incident.status === INCIDENT_STATUS.PROCESSED && wasReopened));

  const handlePasswordResetSuccess = () => {
    setIsResetModalOpen(false);
    setIsSapResetModalOpen(false);
    mutate();
    showNotification(
      {
        title: "Success",
        message: "Password has been reset successfully.",
      },
      "success"
    );
  };

  const handleOpenDialog = (context: string) => {
    setDialogContext(context);
    setDialogOpen(true);
  };

  const handleUpdate = async (
    updateData: ActionUpdatePayload & {
      telecomTasks?: string[];
      etlTasks?: string[];
      assignedTeam?: string;
      status?: string;
    }
  ) => {
    if (
      !updateData.comment &&
      !updateData.telecomTasks &&
      !updateData.etlTasks &&
      updateData.action !== "UNLOCK_TYPE" &&
      !updateData.newType
    ) {
      return;
    }

    setIsLoading(true);
    const payload: IncidentPatchPayload = { ...updateData };
    if (incident?.status === INCIDENT_STATUS.NEW && !payload.status) {
      payload.status = INCIDENT_STATUS.PROCESSED;
    }
    if (updateData.telecomTasks) {
      payload.assignedTeam = TEAMS.TELECOM;
      payload.status = INCIDENT_STATUS.PENDING_TELECOM_ACTION;
      payload.comment = `Referred to Telecom with tasks:\n- ${updateData.telecomTasks.join(
        "\n- "
      )}\n\n---\n${updateData.comment}`;
    } else if (updateData.etlTasks) {
      payload.assignedTeam = TEAMS.ETL;
      payload.status = INCIDENT_STATUS.PENDING_ETL;
      payload.comment = `Referred to ETL with tasks:\n- ${updateData.etlTasks.join(
        "\n- "
      )}\n\n---\n${updateData.comment}`;
    }
    const optimisticType: IncidentTypeDTO | null | undefined = payload.newType
      ? { id: incident.incidentType?.id ?? "", name: payload.newType }
      : incident.incidentType;
    const optimisticAuditEntry: AuditEntryDTO = {
      id: "optimistic-" + Math.random(),
      author: user?.name ?? "Unknown",
      action: payload.action || AUDIT_ACTIONS.ACTION_TAKEN,
      comment:
        payload.comment || `Incident Type changed to "${payload.newType}".`,
      timestamp: new Date().toISOString(),
      isEdited: false,
      incidentId: incident.id,
    };
    mutate(
      (currentData) => {
        if (!currentData) return currentData;
        return {
          ...currentData,
          status: payload.status || currentData.status,
          incidentType: optimisticType,
          isTypeLocked: payload.newType ? true : currentData.isTypeLocked,
          auditTrail: [...(currentData.auditTrail ?? []), optimisticAuditEntry],
        };
      },
      false
    );
    setTimeout(() => auditTrailRef.current?.scrollToBottom(), 0);

    try {
      const updatedIncident = await updateIncidentAPI(params.id, payload);
      showNotification(
        { title: "Success", message: "Incident updated successfully." },
        "success"
      );
      mutate(updatedIncident, false);
    } catch (err) {
      showNotification(
        {
          title: "Update Failed",
          message: err instanceof Error ? err.message : "Update failed",
        },
        "error"
      );
      mutate();
    } finally {
      setIsLoading(false);
    }
  };
  const handleTelecomReferralSubmit = (
    dataFromModal: ReferralSubmitPayload
  ) => {
    handleUpdate({
      telecomTasks: dataFromModal.tasks,
      comment: dataFromModal.comment,
    });
    setTelecomReferralModalOpen(false);
  };
  const handleEtlReferralSubmit = (dataFromModal: ReferralSubmitPayload) => {
    handleUpdate({
      etlTasks: dataFromModal.tasks,
      comment: dataFromModal.comment,
    });
    setEtlReferralModalOpen(false);
  };

  const handleConfirmResolve = async (
    resolutionData: ResolutionConfirmPayload
  ) => {
    setIsLoading(true);
    const payload: IncidentPatchPayload = { ...resolutionData };
    switch (resolutionData.action) {
      case RESOLUTION_ACTIONS.ACCEPT_CLOSE:
        payload.status = INCIDENT_STATUS.CLOSED;
        break;
      case RESOLUTION_ACTIONS.RE_OPEN:
        payload.status = INCIDENT_STATUS.PROCESSED;
        payload.rating = null;
        break;
      case RESOLUTION_ACTIONS.CLOSE:
        payload.status = INCIDENT_STATUS.CLOSED;
        break;
      case RESOLUTION_ACTIONS.RESOLVE:
        payload.status = INCIDENT_STATUS.RESOLVED;
        break;
      default:
        setIsLoading(false);
        return;
    }
    if (resolutionData.action !== RESOLUTION_ACTIONS.RE_OPEN) {
      setOptimisticallyResolved(true);
    }

    try {
      const updatedIncident = await updateIncidentAPI(params.id, payload);
      showNotification(
        { title: "Success", message: "Incident updated successfully." },
        "success"
      );
      mutate(updatedIncident, false);
    } catch (err) {
      showNotification(
        {
          title: "Update Failed",
          message: err instanceof Error ? err.message : "Update failed",
        },
        "error"
      );
      mutate();
    } finally {
      setOptimisticallyResolved(false);
      setIsLoading(false);
    }
  };
  const handleCommentEdit = async (entryId: string, newComment: string) => {
    if (!incident) return;
    setIsLoading(true);
    try {
      await editCommentAPI(incident.id, entryId, newComment);
      mutate();
    } catch (err) {
      showNotification(
        {
          title: "Edit Failed",
          message: err instanceof Error ? err.message : "Edit failed",
        },
        "error"
      );
    } finally {
      setIsLoading(false);
    }
  };
  return (
    <>
      <Paper
        sx={{
          pt: 1.4,
          px: 3,
          pb: 1.4,
          display: "flex",
          flexDirection: "column",
        }}
      >
        <Box sx={{ flexShrink: 0, bgcolor: "background.paper" }}>
          <IncidentHeader incident={incident} />
          <Box
            sx={{
              borderBottom: 1,
              borderColor: "divider",
              width: "99%",
              mx: "auto",
            }}
          >
            <Tabs
              value={activeTab}
              onChange={handleTabChange}
              aria-label="incident detail tabs"
            >
              <Tab label="Audit Trail & Actions" id="incident-tab-0" />
              <Tab label="Full Details" id="incident-tab-1" />
            </Tabs>
          </Box>
        </Box>
        <Box
          sx={{
            flexGrow: 1,
            overflowY: "auto",
            py: 2,
            mx: "auto",
            width: "99%",
          }}
        >
          <TabPanel value={activeTab} index={0}>
            <Stack spacing={3}>
              <Box>
                <IncidentAuditTrail
                  ref={auditTrailRef}
                  auditTrail={incident.auditTrail || []}
                  incident={incident}
                  onCommentEdit={handleCommentEdit}
                />
              </Box>
              {showActionArea && incident.status !== INCIDENT_STATUS.CLOSED && (
                <Box>
                  {canUserConfirm ? (
                    <Paper
                      elevation={3}
                      sx={{ p: 3, width: "99%", mx: "auto" }}
                    >
                      <ResolutionDialog
                        inline={true}
                        onConfirm={handleConfirmResolve}
                        context={DIALOG_CONTEXTS.USER_CONFIRM_RESOLUTION}
                      />
                    </Paper>
                  ) : (
                    <IncidentActionForm
                      incident={incident}
                      onUpdate={handleUpdate}
                      onOpenResolveDialog={() =>
                        handleOpenDialog(DIALOG_CONTEXTS.ADMIN_RESOLVE_CLOSE)
                      }
                      showResetButton={showResetButton}
                      onOpenResetDialog={() => setIsResetModalOpen(true)}
                      showSapResetButton={showSapResetButton}
                      onOpenSapResetDialog={() => setIsSapResetModalOpen(true)}
                      isRequestor={isRequestor}
                      canUserClose={canUserClose}
                      onUserClose={() =>
                        handleOpenDialog(DIALOG_CONTEXTS.USER_CLOSE)
                      }
                      canUserConfirm={canUserConfirm}
                      onUserConfirm={() =>
                        handleOpenDialog(
                          DIALOG_CONTEXTS.USER_CONFIRM_RESOLUTION
                        )
                      }
                      isDisabled={isDisabled}
                      onOpenTelecomReferralDialog={() =>
                        setTelecomReferralModalOpen(true)
                      }
                      onOpenEtlReferralDialog={() => {
                        setEtlReferralModalOpen(true);
                      }}
                      isAdmin={isAdmin}
                      isAssignedAMC={isAssignedAMC}
                      isTelecomUser={isTelecomUser}
                      isEtlUser={isEtlUser}
                    />
                  )}
                </Box>
              )}
            </Stack>
          </TabPanel>
          <TabPanel value={activeTab} index={1}>
            <IncidentDetailsCard
              incident={incident}
              onOpenDescriptionModal={() => setDescriptionModalOpen(true)}
            />
          </TabPanel>
        </Box>
      </Paper>
      <ResolutionDialog
        open={isDialogOpen}
        onClose={() => setDialogOpen(false)}
        onConfirm={handleConfirmResolve}
        context={dialogContext}
      />
      <ResetPasswordModal
        open={isResetModalOpen}
        onClose={() => setIsResetModalOpen(false)}
        incident={incident}
        onSuccess={handlePasswordResetSuccess}
      />
      <SapPasswordResetModal
        open={isSapResetModalOpen}
        onClose={() => setIsSapResetModalOpen(false)}
        incident={incident}
        onSuccess={handlePasswordResetSuccess}
      />
      <DescriptionModal
        open={isDescriptionModalOpen}
        onClose={() => setDescriptionModalOpen(false)}
        description={incident?.description ?? ""}
      />
      <TelecomReferralModal
        open={isTelecomReferralModalOpen}
        onClose={() => setTelecomReferralModalOpen(false)}
        onSubmit={handleTelecomReferralSubmit}
      />
      <EtlReferralModal
        open={isEtlReferralModalOpen}
        onClose={() => setEtlReferralModalOpen(false)}
        onSubmit={handleEtlReferralSubmit}
      />
    </>
  );
}
