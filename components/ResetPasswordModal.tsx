"use client";

import { jsonFetcher } from "@/lib/fetcher";
import * as React from "react";
import useSWR from "swr";
import {
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  TextField,
  CircularProgress,
  Box,
  Alert,
  Stack,
  IconButton,
  InputAdornment,
  FormControl,
  InputLabel,
  OutlinedInput,
  Tooltip,
  Typography,
  Paper,
  DialogContentText,
  Table,
  TableBody,
  TableCell,
  TableRow,
} from "@mui/material";
import Visibility from "@mui/icons-material/Visibility";
import VisibilityOff from "@mui/icons-material/VisibilityOff";
import type { IncidentDTO, UserSummaryDTO } from "@/lib/types";

const fetcher = jsonFetcher;

export interface ResetPasswordModalProps {
  open: boolean;
  onClose: () => void;
  onSuccess: () => void;
  incident?: IncidentDTO | null;
}

export default function ResetPasswordModal({
  open,
  onClose,
  onSuccess,
  incident,
}: ResetPasswordModalProps) {
  const [adminPassword, setAdminPassword] = React.useState("");
  const [showPassword, setShowPassword] = React.useState(false);
  const [ticketNo, setTicketNo] = React.useState("");
  const [isLoading, setIsLoading] = React.useState(false);
  const [error, setError] = React.useState("");

  const isTicketNoPreFilled = !!incident?.affectedTicketNo;

  React.useEffect(() => {
    if (incident?.affectedTicketNo) {
      setTicketNo(incident.affectedTicketNo);
    } else {
      setTicketNo("");
    }
  }, [incident]);

  const { data: affectedUser, error: userError } = useSWR<UserSummaryDTO & { error?: string }>(
    ticketNo && ticketNo.length === 6 ? `/api/users/${ticketNo}` : null,
    fetcher
  );

  const handleClose = () => {
    if (isLoading) return;
    setAdminPassword("");
    setError("");
    onClose();
  };

  const handleSubmit = async () => {
    if (!incident) return;
    setIsLoading(true);
    setError("");
    try {
      const response = await fetch("/api/admin/change-ess-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          adminPassword,
          targetTicketNo: ticketNo.trim(),
          incidentId: incident.id,
        }),
      });
      const result = (await response.json()) as { error?: string };
      if (!response.ok) {
        throw new Error(result.error || "An unknown error occurred.");
      }
      onSuccess();
    } catch (err) {
      setError(err instanceof Error ? err.message : "An unknown error occurred.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Dialog open={open} onClose={handleClose} fullWidth maxWidth="xs">
      <DialogTitle>ESS Password Reset Authorization</DialogTitle>
      <DialogContent>
        {error && (
          <Alert severity="error" sx={{ mb: 2 }}>
            {error}
          </Alert>
        )}

        <DialogContentText sx={{ mb: 2 }}>
          To perform this sensitive action, please enter your password for
          verification.
        </DialogContentText>

        <Stack spacing={2} sx={{ pt: 1 }}>
          <TextField
            required
            autoFocus={!isTicketNoPreFilled}
            id="target-ticket-no"
            label="Affected Employee's Ticket No"
            type="text"
            fullWidth
            variant="outlined"
            value={ticketNo}
            onChange={(e) => setTicketNo(e.target.value.trim())}
            disabled={isLoading || isTicketNoPreFilled}
            inputProps={{ maxLength: 6 }}
          />
          {affectedUser && !affectedUser.error && (
            <Paper variant="outlined" sx={{ p: 1.5, bgcolor: "action.hover" }}>
              <Table
                size="small"
                sx={{
                  "& .MuiTableCell-root": {
                    border: "1px solid rgba(224, 224, 224, 1)",
                  },
                }}
              >
                <TableBody>
                  <TableRow>
                    <TableCell sx={{ fontWeight: "bold" }}>
                      ESS User ID
                    </TableCell>
                    <TableCell>{affectedUser.ticketNo}</TableCell>
                  </TableRow>
                  <TableRow>
                    <TableCell sx={{ fontWeight: "bold" }}>Name</TableCell>
                    <TableCell>
                      <Tooltip title={affectedUser.name} placement="top">
                        <Typography noWrap sx={{ maxWidth: "170px" }}>
                          {affectedUser.name}
                        </Typography>
                      </Tooltip>
                    </TableCell>
                  </TableRow>
                  <TableRow>
                    <TableCell sx={{ fontWeight: "bold" }}>
                      Designation
                    </TableCell>
                    <TableCell>{affectedUser.designation || "N/A"}</TableCell>
                  </TableRow>
                  <TableRow>
                    <TableCell sx={{ fontWeight: "bold" }}>
                      Dept. Name
                    </TableCell>
                    <TableCell>
                      <Tooltip
                        title={affectedUser.department?.name || ""}
                        placement="top"
                      >
                        <Typography noWrap sx={{ maxWidth: "170px" }}>
                          {affectedUser.department?.name}
                        </Typography>
                      </Tooltip>
                    </TableCell>
                  </TableRow>
                  <TableRow>
                    <TableCell sx={{ fontWeight: "bold" }}>
                      Mobile No.
                    </TableCell>
                    <TableCell>{affectedUser.contactNo || "N/A"}</TableCell>
                  </TableRow>
                  <TableRow>
                    <TableCell sx={{ fontWeight: "bold" }}>
                      Last Security Update
                    </TableCell>
                    <TableCell>
                      {affectedUser.passwordLastChanged
                        ? new Date(
                            affectedUser.passwordLastChanged
                          ).toLocaleString("en-IN", {
                            dateStyle: "medium",
                            timeStyle: "short",
                          })
                        : "N/A"}
                    </TableCell>
                  </TableRow>
                </TableBody>
              </Table>
            </Paper>
          )}
          {(userError || affectedUser?.error) && ticketNo.length === 6 && (
            <Alert severity="warning">
              User with that Ticket No. not found.
            </Alert>
          )}
          <FormControl required fullWidth variant="outlined">
            <InputLabel htmlFor="admin-password">
              Enter Your Password to Confirm
            </InputLabel>
            <OutlinedInput
              id="admin-password"
              autoFocus={isTicketNoPreFilled}
              type={showPassword ? "text" : "password"}
              value={adminPassword}
              onChange={(e) => setAdminPassword(e.target.value)}
              disabled={isLoading}
              endAdornment={
                <InputAdornment position="end">
                  <IconButton
                    aria-label="toggle password visibility"
                    onClick={() => setShowPassword(!showPassword)}
                    edge="end"
                  >
                    {showPassword ? <VisibilityOff /> : <Visibility />}
                  </IconButton>
                </InputAdornment>
              }
              label="Enter Your Password to Confirm"
            />
          </FormControl>
        </Stack>
      </DialogContent>
      <DialogActions sx={{ p: "0 24px 20px 24px" }}>
        <Button onClick={handleClose} disabled={isLoading}>
          Cancel
        </Button>
        <Box sx={{ position: "relative" }}>
          <Button
            onClick={handleSubmit}
            variant="contained"
            disabled={
              !adminPassword ||
              !ticketNo ||
              ticketNo.length !== 6 ||
              isLoading ||
              !affectedUser ||
              Boolean(affectedUser.error)
            }
          >
            Reset Password
          </Button>
          {isLoading && (
            <CircularProgress
              size={24}
              sx={{
                position: "absolute",
                top: "50%",
                left: "50%",
                marginTop: "-12px",
                marginLeft: "-12px",
              }}
            />
          )}
        </Box>
      </DialogActions>
    </Dialog>
  );
}
