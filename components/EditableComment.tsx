"use client";

import { AUDIT_ACTIONS } from "@/lib/constants";
import * as React from "react";
import { useSession } from "next-auth/react";
import { SettingsContext } from "@/context/SettingsContext";
import Box from "@mui/material/Box";
import TextField from "@mui/material/TextField";
import IconButton from "@mui/material/IconButton";
import Button from "@mui/material/Button";
import Stack from "@mui/material/Stack";
import Divider from "@mui/material/Divider";
import EditIcon from "@mui/icons-material/Edit";
import SaveIcon from "@mui/icons-material/Save";
import CancelIcon from "@mui/icons-material/Cancel";
import { Chip } from "@mui/material";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

const separator = "\n---\n";

const getSystemPart = (fullComment: string): string | null => {
  if (!fullComment || !fullComment.includes(separator)) {
    return null;
  }
  return fullComment.split(separator)[0];
};

const getUserPart = (fullComment: string): string => {
  if (!fullComment) return "";
  if (!fullComment.includes(separator)) {
    return fullComment;
  }
  return fullComment.split(separator).slice(1).join(separator);
};

export interface EditableCommentProps {
  action: string;
  comment: string;
  author: string;
  onSave: (newComment: string) => void;
  isEdited: boolean;
  incidentStatus: string;
}

export default function EditableComment({
  action,
  comment,
  author,
  onSave,
  isEdited,
  incidentStatus,
}: EditableCommentProps) {
  const [isEditing, setIsEditing] = React.useState(false);
  const [editText, setEditText] = React.useState("");
  const { data: session } = useSession();
  const currentUser = session?.user;
  const { isSpellcheckEnabled } = React.useContext(SettingsContext);

  const isAuthor = currentUser && currentUser.name === author;
  const hasBeenEdited = isEdited;
  const isStatusCorrect = incidentStatus === "Processed";
  const isPasswordReset =
    action === AUDIT_ACTIONS.PASSWORD_RESET ||
    action === AUDIT_ACTIONS.SAP_PASSWORD_RESET;
  const canEdit =
    Boolean(isAuthor) && !hasBeenEdited && isStatusCorrect && !isPasswordReset;

  const handleEditClick = () => {
    setEditText(getUserPart(comment));
    setIsEditing(true);
  };

  const handleSave = () => {
    const systemPart = getSystemPart(comment);
    const finalComment = systemPart
      ? `${systemPart}${separator}${editText}`
      : editText;

    onSave(finalComment);
    setIsEditing(false);
  };

  const handleCancel = () => {
    setIsEditing(false);
  };

  const renderDisplayMode = () => {
    const renderTextWithLineBreaks = (text: string) => {
      const lines = text.split("\n");
      return lines.map((line, index) => (
        // No raw HTML here: comments are typed by employees and read by admins (rehype-raw would run an <iframe srcdoc> in the admin's session).
        <ReactMarkdown key={index} remarkPlugins={[remarkGfm]}>
          {line}
        </ReactMarkdown>
      ));
    };

    const systemPart = getSystemPart(comment);
    const userPart = getUserPart(comment);

    return (
      <Box
        sx={{
          "& p": {
            margin: 0,
            color: "text.secondary",
            fontSize: "0.875rem",
            whiteSpace: "pre-wrap",
          },
        }}
      >
        {systemPart && renderTextWithLineBreaks(systemPart)}
        {userPart && systemPart && <Divider sx={{ my: 1, borderStyle: "dashed" }} />}
        {userPart && renderTextWithLineBreaks(userPart)}
      </Box>
    );
  };

  if (isEditing) {
    const isCommentUnchanged =
      !editText.trim() || editText.trim() === getUserPart(comment).trim();

    return (
      <Box sx={{ my: 0.5, py: 1 }}>
        <TextField
          variant="outlined"
          size="small"
          fullWidth
          multiline
          rows={4}
          value={editText}
          onChange={(e) => setEditText(e.target.value)}
          autoFocus
          spellCheck={isSpellcheckEnabled}
          label="Edit your comment"
        />
        <Stack direction="row" spacing={1} sx={{ mt: 1 }}>
          <Button
            size="small"
            variant="contained"
            startIcon={<SaveIcon />}
            onClick={handleSave}
            disabled={isCommentUnchanged}
          >
            Save
          </Button>
          <Button
            size="small"
            variant="outlined"
            startIcon={<CancelIcon />}
            onClick={handleCancel}
          >
            Cancel
          </Button>
        </Stack>
      </Box>
    );
  }

  return (
    <Box
      sx={{
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        "&:hover .edit-button": { opacity: canEdit ? 1 : 0.2 },
        minHeight: "36px",
      }}
    >
      <Box sx={{ flexGrow: 1, mt: 0.5 }}>{renderDisplayMode()}</Box>
      {hasBeenEdited && (
        <Chip label="Edited" size="small" sx={{ ml: 1, alignSelf: "center" }} />
      )}
      <IconButton
        className="edit-button"
        size="small"
        onClick={handleEditClick}
        disabled={!canEdit}
        sx={{ ml: 1, opacity: canEdit ? 0 : 0.2, transition: "opacity 0.2s" }}
        title={
          isAuthor
            ? hasBeenEdited
              ? "Already edited once"
              : isStatusCorrect
              ? "Edit comment"
              : "Cannot edit unless status is Processed"
            : "Can only edit your own comments"
        }
      >
        <EditIcon fontSize="inherit" />
      </IconButton>
    </Box>
  );
}
