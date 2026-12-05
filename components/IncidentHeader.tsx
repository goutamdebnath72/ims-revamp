"use client";

import { copyText } from "@/lib/clipboard";
import React from "react";
import {
  Box,
  Typography,
  Paper,
  Chip,
  Stack,
  IconButton,
  Tooltip,
  type ChipProps,
} from "@mui/material";
import ContentCopyIcon from "@mui/icons-material/ContentCopy";
import { NotificationContext } from "@/context/NotificationContext";
import type { IncidentDTO } from "@/lib/types";

// Helper to determine chip color based on status
const getStatusColor = (status: string): ChipProps["color"] => {
  switch (status) {
    case "New":
      return "info";
    case "Processed":
      return "primary";
    case "Pending Telecom Action":
    case "Pending ETL Action":
      return "warning";
    case "Resolved":
      return "success";
    case "Closed":
      return "default";
    default:
      return "default";
  }
};

// Helper to determine chip color based on priority
const getPriorityColor = (priority: string): ChipProps["color"] => {
  switch (priority) {
    case "High":
      return "error";
    case "Medium":
      return "warning";
    case "Low":
      return "info";
    default:
      return "default";
  }
};

export default function IncidentHeader({ incident }: { incident?: IncidentDTO | null }) {
  const { showNotification } = React.useContext(NotificationContext);

  if (!incident) return null;

  const handleCopyId = async () => {
    const copied = await copyText(incident.id);
    showNotification(
      copied
        ? { title: "Copied!", message: `Incident ID ${incident.id} copied to clipboard.` }
        : { title: "Not copied", message: `Your browser blocked copying. The Incident ID is ${incident.id}.` },
      copied ? "success" : "error"
    );
  };

  return (
    <Paper
      elevation={3}
      sx={{
        mx: "auto",
        width: "99%",
        px: 4,
        py: 2,
        mb: 2,
        bgcolor: "background.default",
      }}
    >
      <Stack
        direction={{ xs: "column", md: "row" }}
        justifyContent="space-between"
        alignItems={{ xs: "flex-start", md: "center" }}
        spacing={1.0}
      >
        <Box sx={{ minWidth: 0 }}>
          <Stack
            direction="row"
            alignItems="center"
            spacing={1}
            sx={{ mb: 1.5 }}
          >
            <Typography
              variant="h5"
              component="h1"
              noWrap
              title={incident.jobTitle}
            >
              {incident.jobTitle}
            </Typography>
            <Tooltip title="Copy Incident ID">
              <IconButton onClick={handleCopyId} size="small">
                <ContentCopyIcon sx={{ fontSize: "1rem" }} />
              </IconButton>
            </Tooltip>
          </Stack>
          <Typography variant="body2" color="text.secondary" noWrap>
            ID: {incident.id} | Raised by:{" "}
            <strong>{incident.requestor?.name}</strong>
          </Typography>
        </Box>
        <Stack
          direction="row"
          spacing={1}
          alignItems="center"
          flexWrap="wrap"
          useFlexGap
        >
          <Chip
            label={incident.status}
            color={getStatusColor(incident.status)}
            size="small"
            sx={{ fontWeight: 600 }}
          />
          <Chip
            label={`P: ${incident.priority}`}
            color={getPriorityColor(incident.priority)}
            size="small"
            variant="outlined"
          />
          <Chip
            label={incident.incidentType?.name}
            size="small"
            variant="outlined"
          />
        </Stack>
      </Stack>
    </Paper>
  );
}
