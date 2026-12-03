// components/IncidentDataGrid.tsx

"use client";

import React, { memo } from "react";
import { useRouter } from "next/navigation";
import Box from "@mui/material/Box";
import { DataGrid, type GridColDef, type GridRowParams } from "@mui/x-data-grid";
import { Chip, Tooltip, type ChipProps } from "@mui/material";
import { DateTime } from "luxon";
import { useLoading } from "@/context/LoadingContext";
import type { IncidentDTO } from "@/lib/types";

const columns: GridColDef<IncidentDTO>[] = [
  { field: "id", headerName: "Incident No.", flex: 1.5, minWidth: 200 },
  {
    field: "incidentType",
    headerName: "Incident Type",
    flex: 1.5,
    minWidth: 200,
    valueGetter: (_value, row) => row.incidentType?.name || "",
  },
  { field: "location", headerName: "Location", flex: 1.5, minWidth: 200 },
  {
    field: "requestor",
    headerName: "Requestor",
    flex: 1.2,
    minWidth: 180,
    valueGetter: (_value, row) => row.requestor?.name || "",
  },
  {
    field: "priority",
    headerName: "Priority",
    width: 120,
    renderCell: (params) => {
      const priority = String(params.value ?? "");
      let color: ChipProps["color"] = "default";
      if (priority === "High") color = "error";
      if (priority === "Medium") color = "warning";
      return <Chip label={priority} color={color} size="small" />;
    },
  },
  {
    field: "status",
    headerName: "Status",
    width: 120,
    renderCell: (params) => {
      const status = String(params.value ?? "");
      let color: ChipProps["color"] = "default";
      if (status === "New") color = "success";
      if (status === "Processed") color = "info";
      if (status === "Resolved") color = "success";
      if (status === "Closed") color = "default";
      const variant = status === "New" ? "outlined" : "filled";
      const chipStyles =
        status === "Resolved" || status === "Processed"
          ? { color: "#fff" }
          : {};
      return (
        <Tooltip
          title={status}
          arrow
          componentsProps={{
            tooltip: {
              sx: {
                bgcolor: "#333",
                fontSize: "0.8rem",
                letterSpacing: "0.5px",
              },
            },
          }}
        >
          <Chip
            label={status}
            color={color}
            size="small"
            variant={variant}
            sx={chipStyles}
          />
        </Tooltip>
      );
    },
  },
  {
    field: "reportedOn",
    headerName: "Reported On",
    width: 180,
    type: "dateTime",
    valueGetter: (value: unknown) => {
      if (!value) return null;
      if (value instanceof Date) return value;
      return DateTime.fromISO(String(value)).toJSDate();
    },
  },
];

export interface IncidentDataGridProps {
  rows: IncidentDTO[];
  loading?: boolean;
}

function IncidentDataGrid({ rows, loading }: IncidentDataGridProps) {
  console.log("IncidentDataGrid loading prop:", loading);

  const router = useRouter();
  const { setIsLoading } = useLoading();

  const handleRowClick = (params: GridRowParams<IncidentDTO>) => {
    setIsLoading(true);
    const incidentId = params.row.id;
    router.push(`/incidents/${incidentId}`);
  };

  return (
    <Box sx={{ position: "relative", height: "100%", width: "100%" }}>
      <DataGrid
        rows={rows.filter((row) => row && row.id)}
        columns={columns}
        loading={loading}
        onRowClick={handleRowClick}
        hideFooter={true}
        sx={{
          "& .MuiDataGrid-row:hover": {
            cursor: "pointer",
          },
          "& .MuiDataGrid-loadingOverlay": {
            backgroundColor: "rgba(255, 255, 255, 0.7)",
          },
        }}
        initialState={{
          pagination: {
            paginationModel: { page: 0, pageSize: 20 },
          },
          sorting: {
            sortModel: [{ field: "reportedOn", sort: "desc" }],
          },
        }}
        pageSizeOptions={[10, 20, 50]}
        checkboxSelection
        disableRowSelectionOnClick
      />
    </Box>
  );
}

export default memo(IncidentDataGrid);
