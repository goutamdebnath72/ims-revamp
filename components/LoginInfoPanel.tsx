"use client";

import * as React from "react";
import {
  Box,
  Paper,
  Typography,
  List,
  ListItem,
  ListItemText,
  Chip,
} from "@mui/material";

/* ===========================
   Fluid scaling math (desktop)
   =========================== */
const VW_MIN = 1200; // ~13" widths begin
const VW_MAX = 1920; // ~24" widths end

function fluidPx(minPx: number, maxPx: number): string {
  const m = ((maxPx - minPx) / (VW_MAX - VW_MIN)) * 100;
  const b = minPx - (m * VW_MIN) / 100;
  return `clamp(${minPx}px, calc(${b}px + ${m}vw), ${maxPx}px)`;
}
function fluidRem(minRem: number, maxRem: number): string {
  const minPx = minRem * 16;
  const maxPx = maxRem * 16;
  const m = ((maxPx - minPx) / (VW_MAX - VW_MIN)) * 100;
  const b = minPx - (m * VW_MIN) / 100;
  return `clamp(${minRem}rem, calc(${(b / 16).toFixed(4)}rem + ${m}vw), ${maxRem}rem)`;
}
function fluidEm(minEm: number, maxEm: number): string {
  const minPx = minEm * 16;
  const maxPx = maxEm * 16;
  const m = ((maxPx - minPx) / (VW_MAX - VW_MIN)) * 100;
  const b = minPx - (m * VW_MIN) / 100;
  return `clamp(${minEm}em, calc(${(b / 16).toFixed(4)}em + ${m}vw), ${maxEm}em)`;
}

/* ----------------------------------------
   NEED-TO-KNOW design tokens (central knobs)
   ---------------------------------------- */
const NTK = {
  ar: 0.7,
  cardW: fluidPx(280, 500),
  padOuter: fluidPx(10, 18),

  innerAR: 0.6,
  innerFracW: 0.98,
  innerPad: fluidPx(12, 20),

  headTop: fluidPx(6, 12),
  headFS: fluidRem(1.1, 1.45),
  headLS: fluidEm(0.16, 0.22),
  headLineW: fluidPx(20, 80),
  headLineH: fluidPx(2, 3),

  liFS: fluidRem(0.95, 1.3),
  liLH: 1.5,
  liGapY: fluidPx(8, 20),

  bulletSz: fluidPx(7, 12),
  bulletGapX: fluidPx(10, 16),
  bulletColor: "#4b7bd6",
  bulletAlign: fluidEm(0.75, 1.0),

  paxFS: fluidRem(1.05, 1.35),
  paxLS: fluidEm(0.05, 0.09),
  paxPx: fluidPx(7, 14),
  paxPy: fluidPx(2, 10),
};

function LegendTitle() {
  return (
    <Box
      sx={{
        display: "grid",
        gridTemplateColumns: "1fr auto 1fr",
        alignItems: "center",
        columnGap: fluidPx(8, 14),
        mt: NTK.headTop,
        mb: fluidPx(12, 18),
      }}
    >
      <Box
        sx={{
          width: NTK.headLineW,
          height: NTK.headLineH,
          bgcolor: "text.primary",
          opacity: 0.8,
          justifySelf: "start",
          borderRadius: 1,
        }}
      />
      <Typography
        sx={{
          fontSize: NTK.headFS,
          fontWeight: 800,
          letterSpacing: NTK.headLS,
          whiteSpace: "nowrap",
          textTransform: "uppercase",
          lineHeight: 1.1,
        }}
      >
        NEED TO KNOW
      </Typography>
      <Box
        sx={{
          width: NTK.headLineW,
          height: NTK.headLineH,
          bgcolor: "text.primary",
          opacity: 0.8,
          justifySelf: "end",
          borderRadius: 1,
        }}
      />
    </Box>
  );
}

function Bullet() {
  return (
    <Box
      sx={{
        width: NTK.bulletSz,
        height: NTK.bulletSz,
        borderRadius: "50%",
        bgcolor: NTK.bulletColor,
        flexShrink: 0,
        mt: NTK.bulletAlign,
        mr: NTK.bulletGapX,
      }}
    />
  );
}

export default function LoginInfoPanel() {
  const innerFracH = Math.max(
    0,
    Math.min(1, 1 - (1 - NTK.innerFracW) / NTK.ar)
  );

  return (
    <Box
      sx={{
        width: NTK.cardW,
        aspectRatio: NTK.ar,
        display: "flex",
      }}
    >
      <Paper
        elevation={8}
        sx={{
          width: "100%",
          height: "100%",
          p: NTK.padOuter,
          borderRadius: 2,
          bgcolor: "background.paper",
          boxSizing: "border-box",
          display: "flex",
        }}
      >
        <Box
          sx={{
            width: `${NTK.innerFracW * 100}%`,
            height: `${innerFracH * 100}%`,
            m: "auto",
            border: "2px solid",
            borderColor: "text.primary",
            borderRadius: "6px",
            p: NTK.innerPad,
            display: "flex",
            flexDirection: "column",
            overflow: "auto",
            boxShadow: "0 10px 24px rgba(0,0,0,.06)",
          }}
        >
          <LegendTitle />

          <List
            disablePadding
            sx={{
              "& .ntk-item": {
                display: "flex",
                alignItems: "flex-start",
                py: NTK.liGapY,
              },
              "& .ntk-text": {
                fontSize: NTK.liFS,
                lineHeight: NTK.liLH,
              },
            }}
          >
            <ListItem className="ntk-item" disableGutters>
              <Bullet />
              <ListItemText
                primaryTypographyProps={{ className: "ntk-text" }}
                primary={
                  <>
                    Sign in using your Employee Self Service (Payslip Viewing)
                    Credentials.
                  </>
                }
              />
            </ListItem>

            <ListItem className="ntk-item" disableGutters>
              <Bullet />
              <ListItemText
                primaryTypographyProps={{
                  className: "ntk-text",
                  sx: { textDecoration: "underline" },
                }}
                primary="Read Before Login"
              />
            </ListItem>

            <ListItem className="ntk-item" disableGutters>
              <Bullet />
              <ListItemText
                primaryTypographyProps={{
                  className: "ntk-text",
                  sx: { textDecoration: "underline" },
                }}
                primary="Terms of Use"
              />
            </ListItem>

            <ListItem className="ntk-item" disableGutters>
              <Bullet />
              <ListItemText
                primaryTypographyProps={{ className: "ntk-text" }}
                primary={
                  <Box
                    sx={{
                      display: "flex",
                      alignItems: "center",
                      gap: fluidPx(8, 12),
                    }}
                  >
                    <span>Help Desk PAX:</span>
                    <Chip
                      label="42046"
                      color="primary"
                      variant="outlined"
                      sx={{
                        "& .MuiChip-label": {
                          fontWeight: 700,
                          fontSize: NTK.paxFS,
                          letterSpacing: NTK.paxLS,
                          px: NTK.paxPx,
                          py: NTK.paxPy,
                        },
                      }}
                    />
                  </Box>
                }
              />
            </ListItem>
          </List>
        </Box>
      </Paper>
    </Box>
  );
}
