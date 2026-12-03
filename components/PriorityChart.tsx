"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { DateTime } from "luxon";
import {
  PieChart,
  Pie,
  Cell,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from "recharts";
import { Paper, Typography, Box } from "@mui/material";

const COLORS: Record<string, string> = {
  High: "#f44336",
  Medium: "#ed6c02",
  Low: "#6c757d",
};

export interface PriorityDatum {
  name: string;
  value: number;
}

export interface PriorityChartProps {
  data: PriorityDatum[];
  view?: string;
  dateRange: { start: DateTime | null; end: DateTime | null };
  userRole?: string;
  shift?: string;
  incidentTypeFilter?: string;
}

export default function PriorityChart({
  data,
  view,
  dateRange,
  userRole,
  shift,
  incidentTypeFilter,
}: PriorityChartProps) {
  const router = useRouter();
  const hasData = data.some((item) => item.value > 0);

  // --- START: DYNAMIC RADIUS LOGIC ---
  const [radius, setRadius] = React.useState(100);

  React.useEffect(() => {
    const handleResize = () => {
      if (window.innerWidth >= 1800) {
        setRadius(110);
      } else {
        setRadius(100);
      }
    };

    handleResize();
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);
  // --- END: DYNAMIC RADIUS LOGIC ---

  const handlePieClick = (entryData: { name?: string }) => {
    if (entryData && entryData.name) {
      const category = userRole === "sys_admin" ? view || "general" : "general";
      const params = new URLSearchParams();
      params.append("priority", entryData.name);
      params.append("category", category);
      params.append("status", "open");
      if (incidentTypeFilter) {
        params.append("incidentType", incidentTypeFilter);
      }
      if (shift && shift !== "All") {
        params.append("shift", shift);
      }
      if (dateRange.start) {
        const iso = dateRange.start.toISO();
        if (iso) params.append("startDate", iso);
      }
      if (dateRange.end) {
        const iso = dateRange.end.toISO();
        if (iso) params.append("endDate", iso);
      }
      router.push(`/search?${params.toString()}`);
    }
  };

  return (
    <Paper elevation={0} sx={{ p: 3, height: "350px" }}>
      <Typography variant="h6" gutterBottom>
        Open Incidents by Priority
      </Typography>
      <ResponsiveContainer width="100%" height="90%">
        {hasData ? (
          <PieChart>
            <Pie
              data={data}
              cx="50%"
              cy="50%"
              labelLine={false}
              outerRadius={radius}
              fill="#8884d8"
              dataKey="value"
              nameKey="name"
              label={(entry) => `${entry.name}: ${entry.value}`}
              onClick={handlePieClick}
            >
              {data.map((entry, index) => (
                <Cell
                  key={`cell-${index}`}
                  fill={COLORS[entry.name]}
                  stroke="#FFFFFF"
                  strokeWidth={2}
                  style={{ cursor: "pointer" }}
                  onMouseDown={(e) => e.preventDefault()}
                />
              ))}
            </Pie>
            <Tooltip />
            <Legend wrapperStyle={{ fontSize: "14px", paddingTop: "10px" }} />
          </PieChart>
        ) : (
          <Box
            display="flex"
            justifyContent="center"
            alignItems="center"
            height="100%"
          >
            <Typography color="text.secondary">
              No open incidents to display.
            </Typography>
          </Box>
        )}
      </ResponsiveContainer>
    </Paper>
  );
}
