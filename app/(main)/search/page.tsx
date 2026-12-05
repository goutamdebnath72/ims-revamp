// app/(main)/search/page.tsx

"use client";

import { jsonFetcher } from "@/lib/fetcher";
import React, { useContext, useEffect } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { SearchContext } from "@/context/SearchContext";
import { useLoading } from "@/context/LoadingContext";
import {
  Box,
  Typography,
  Paper,
  Stack,
  IconButton,
  useMediaQuery,
} from "@mui/material";
import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import ArrowForwardIcon from "@mui/icons-material/ArrowForward";
import AddIcon from "@mui/icons-material/Add";
import RemoveIcon from "@mui/icons-material/Remove";
import IncidentSearchForm from "@/components/IncidentSearchForm";
import IncidentDataGrid from "@/components/IncidentDataGrid";
import { DateTime } from "luxon";
import useSWR from "swr";
import type { DepartmentDTO, IncidentTypeDTO } from "@/lib/types";

const fetcher = jsonFetcher;

export default function SearchPage() {
  const needsHeightAdjustment = useMediaQuery("(min-height: 700px)");
  const searchParams = useSearchParams();
  const isSystemViewLocked =
    searchParams.get("category")?.toLowerCase() === "system";

  const {
    criteria,
    hasSearched,
    page,
    incidentData,
    isLoading,
    handleSearch,
    handlePageChange,
    setCriteria,
    user,
    pageSize,
    setPageSize,
  } = useContext(SearchContext);
  const { setIsLoading } = useLoading();
  const router = useRouter();

  const { data: incidentTypesData } = useSWR<IncidentTypeDTO[]>(
    "/api/incident-types",
    fetcher,
    {
      revalidateOnFocus: false,
    }
  );
  const { data: departmentsData } = useSWR<DepartmentDTO[]>(
    "/api/departments",
    fetcher,
    {
      revalidateOnFocus: false,
    }
  );

  const incidentTypes = incidentTypesData || [];
  const departments = departmentsData || [];

  useEffect(() => {
    setIsLoading(isLoading);
  }, [isLoading, setIsLoading]);

  const handlePageSizeChange = (newPageSize: number) => {
    setPageSize(newPageSize);
    const params = new URLSearchParams(window.location.search);
    params.set("page", "1");
    params.set("limit", newPageSize.toString());
    router.push(`/search?${params.toString()}`);
  };

  const handleIncrementPageSize = () => {
    if (pageSize < 50) {
      handlePageSizeChange(pageSize + 5);
    }
  };

  const handleDecrementPageSize = () => {
    if (pageSize > 10) {
      handlePageSizeChange(pageSize - 5);
    }
  };

  const getHeading = () => {
    if (
      user?.role === "sys_admin" &&
      criteria.category?.toLowerCase() === "system"
    )
      return "Search & Archive (SYS)";
    return "Search & Archive";
  };

  const formatFilterText = () => {
    const parts: string[] = [];
    const { dateRange, shift } = criteria;
    if (dateRange?.start && dateRange?.end) {
      const start = dateRange.start;
      const end = dateRange.end;
      const now = DateTime.local().setZone("Asia/Kolkata");
      if (start.hasSame(now, "day")) parts.push("Today");
      else if (start.toISODate() === end.toISODate())
        parts.push(start.toFormat("d MMM, yyyy"));
      else
        parts.push(
          `${start.toFormat("d MMM")} - ${end.toFormat("d MMM, yyyy")}`
        );
    } else parts.push("All Time");
    if (shift && shift !== "any") parts.push(`Shift: ${shift}`);
    return parts.join("  |  ");
  };

  return (
    <Stack
      spacing={2}
      sx={{
        display: "flex",
        flexDirection: "column",
        height: needsHeightAdjustment
          ? "calc(100vh - 128px)"
          : "calc(100vh - 112px)",
      }}
    >
      <Paper elevation={2} sx={{ p: 2, bgcolor: "background.default" }}>
        <Typography variant="h4" sx={{ mb: 2 }}>
          {getHeading()}
        </Typography>
        <IncidentSearchForm
          criteria={criteria}
          onCriteriaChange={setCriteria}
          onSearch={handleSearch}
          isLoading={isLoading}
          incidentTypes={incidentTypes}
          departments={departments}
          isSystemViewLocked={isSystemViewLocked}
        />
      </Paper>
      <Paper
        elevation={2}
        sx={{
          p: 2,
          display: "flex",
          flexDirection: "column",
          flexGrow: 1,
        }}
      >
        {hasSearched ? (
          <>
            <Box sx={{ display: "flex", alignItems: "center", mb: 2, gap: 2 }}>
              <Typography variant="h5" component="h2">
                Search Results
              </Typography>
              <Typography
                variant="body1"
                color="text.primary"
                sx={{ fontWeight: 500, position: "relative", top: "1px" }}
              >
                ({formatFilterText()})
              </Typography>
            </Box>

            {isLoading ? (
              <Box
                sx={{
                  flexGrow: 1,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <Typography variant="h6" color="text.secondary">
                  Loading...
                </Typography>
              </Box>
            ) : (
              <>
                <Box sx={{ flexGrow: 1, display: "flex", minHeight: "400px" }}>
                  <IncidentDataGrid rows={incidentData?.incidents || []} />
                </Box>
                <Box
                  sx={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    pt: 2,
                  }}
                >
                  {incidentData?.incidents && (
                    <Typography variant="body2">
                      {incidentData.incidents.length === 0 ? (
                        <>
                          Showing <strong>0</strong> of <strong>0</strong>
                        </>
                      ) : (
                        <>
                          Showing{" "}
                          <strong>
                            {(incidentData.currentPage - 1) * pageSize + 1}–
                            {(incidentData.currentPage - 1) * pageSize +
                              incidentData.incidents.length}
                          </strong>{" "}
                          of <strong>{incidentData.totalIncidents}</strong>
                        </>
                      )}
                    </Typography>
                  )}
                  <Stack direction="row" alignItems="center">
                    <IconButton
                      onClick={handleDecrementPageSize}
                      disabled={pageSize <= 10}
                      size="small"
                    >
                      <RemoveIcon />
                    </IconButton>
                    <Box sx={{ px: 2, minWidth: "80px", textAlign: "center" }}>
                      <Typography variant="body2">
                        {pageSize} per page
                      </Typography>
                    </Box>
                    <IconButton
                      onClick={handleIncrementPageSize}
                      disabled={pageSize >= 50}
                      size="small"
                    >
                      <AddIcon />
                    </IconButton>
                  </Stack>
                  <Stack direction="row" alignItems="center" spacing={1}>
                    <Typography variant="body2">
                      Page {incidentData?.totalPages ? incidentData.currentPage : 0} of{" "}
                      {incidentData?.totalPages || 0}
                    </Typography>
                    <IconButton
                      onClick={() => handlePageChange(page - 1)}
                      disabled={!incidentData || incidentData.currentPage <= 1}
                    >
                      <ArrowBackIcon />
                    </IconButton>
                    <IconButton
                      onClick={() => handlePageChange(page + 1)}
                      disabled={
                        !incidentData ||
                        incidentData.currentPage >= incidentData.totalPages
                      }
                    >
                      <ArrowForwardIcon />
                    </IconButton>
                  </Stack>
                </Box>
              </>
            )}
          </>
        ) : (
          <Box
            sx={{
              flexGrow: 1,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              textAlign: "center",
              color: "text.secondary",
            }}
          >
            <Typography variant="h6">
              Please enter search criteria and click &quot;Search&quot;
            </Typography>
          </Box>
        )}
      </Paper>
    </Stack>
  );
}
