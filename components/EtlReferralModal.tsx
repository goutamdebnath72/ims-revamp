// In components/EtlReferralModal.tsx

"use client";

import * as React from "react";
import {
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  TextField,
  FormGroup,
  FormControlLabel,
  Checkbox,
  Typography,
  Divider,
} from "@mui/material";
import { TEAMS } from "@/lib/constants";

const etlTasksList = ["Hardware Issue", "OS Related Issue"];

export interface ReferralSubmitPayload {
  tasks: string[];
  comment: string;
  assignedTeam: string;
}

export interface EtlReferralModalProps {
  open: boolean;
  onClose: () => void;
  onSubmit: (payload: ReferralSubmitPayload) => void;
}

export default function EtlReferralModal({ open, onClose, onSubmit }: EtlReferralModalProps) {
  const [selectedTasks, setSelectedTasks] = React.useState<string[]>([]);
  const [comment, setComment] = React.useState("");

  const handleTaskChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const { name, checked } = event.target;
    if (checked) {
      setSelectedTasks((prev) => [...prev, name]);
    } else {
      setSelectedTasks((prev) => prev.filter((task) => task !== name));
    }
  };

  const handleSubmit = () => {
    onSubmit({
      tasks: selectedTasks,
      comment,
      assignedTeam: TEAMS.ETL,
    });
    onClose();
  };

  React.useEffect(() => {
    if (!open) {
      setSelectedTasks([]);
      setComment("");
    }
  }, [open]);

  const isSubmitDisabled = selectedTasks.length === 0 || !comment.trim();

  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="sm">
      <DialogTitle sx={{ fontWeight: "bold" }}>
        Refer Incident to ETL
      </DialogTitle>
      <DialogContent>
        <Typography variant="body2" sx={{ mb: 1 }}>
          Select the tasks required from the ETL department and provide any
          additional instructions.
        </Typography>
        <Divider sx={{ my: 2 }} />
        <Typography component="legend" variant="subtitle1" sx={{ mb: 1 }}>
          Required Tasks (Check all that apply)
        </Typography>
        <FormGroup>
          {etlTasksList.map((task) => (
            <FormControlLabel
              key={task}
              control={
                <Checkbox
                  checked={selectedTasks.includes(task)}
                  onChange={handleTaskChange}
                  name={task}
                />
              }
              label={task}
            />
          ))}
        </FormGroup>
        <TextField
          autoFocus
          margin="dense"
          id="referral-comment"
          label="Additional Instructions / Comment"
          type="text"
          fullWidth
          variant="outlined"
          multiline
          rows={4}
          value={comment}
          onChange={(e) => setComment(e.target.value)}
          required
          sx={{ mt: 2 }}
        />
      </DialogContent>
      <DialogActions sx={{ p: "0 24px 16px" }}>
        <Button onClick={onClose}>Cancel</Button>
        <Button
          onClick={handleSubmit}
          variant="contained"
          disabled={isSubmitDisabled}
        >
          Submit Referral
        </Button>
      </DialogActions>
    </Dialog>
  );
}
