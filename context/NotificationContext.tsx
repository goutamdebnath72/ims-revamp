"use client";

import * as React from "react";
import Snackbar, { type SnackbarCloseReason } from "@mui/material/Snackbar";
import Alert, { type AlertColor } from "@mui/material/Alert";
import AlertTitle from "@mui/material/AlertTitle";

export interface NotificationPayload {
  title?: string;
  message: string;
}

export interface NotificationContextValue {
  showNotification: (payload: NotificationPayload, severity?: AlertColor) => void;
}

export const NotificationContext = React.createContext<NotificationContextValue>({
  showNotification: () => {},
});

export default function NotificationProvider({ children }: { children: React.ReactNode }) {
  const [notification, setNotification] = React.useState<{
    open: boolean;
    message: string;
    title: string;
    severity: AlertColor;
  }>({
    open: false,
    message: "",
    title: "",
    severity: "success",
  });

  // This function accepts an object with a title and message
  const showNotification = ({ title = "", message }: NotificationPayload, severity: AlertColor = "success") => {
    setNotification({ open: true, title, message, severity });
  };

  const handleClose = (_event?: React.SyntheticEvent | Event, reason?: SnackbarCloseReason) => {
    if (reason === "clickaway") {
      return;
    }
    setNotification((prev) => ({ ...prev, open: false }));
  };

  return (
    <NotificationContext.Provider value={{ showNotification }}>
      {children}
      <Snackbar
        open={notification.open}
        autoHideDuration={6000}
        onClose={handleClose}
        anchorOrigin={{ vertical: "bottom", horizontal: "right" }}
      >
        <Alert
          onClose={handleClose}
          severity={notification.severity}
          variant="filled"
          sx={{ width: "100%" }}
        >
          {notification.title && <AlertTitle>{notification.title}</AlertTitle>}
          {notification.message}
        </Alert>
      </Snackbar>
    </NotificationContext.Provider>
  );
}
