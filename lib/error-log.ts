// lib/error-log.ts
//
// IMS'S PART OF THE ERROR LOG THAT THE THREE APPS SHARE (dsp-shared/errorLog): in production, every error the server throws or logs with console.error, and what the browser sends to /api/client-errors, is written to
// public.app_error_log with app = "ims". IMS's database sign-in (ims_app) cannot touch that table, so the write goes through the one function error_intake.log_error (sql in the intranet repo: 35_error_log_all_apps.sql).
// I read the log with `npm run errors` in the intranet. Only in production; ERROR_LOG=off switches it off.
import { createServerErrorLog, fromDataSource, recordViaIntake, type RawError } from "dsp-shared/errorLog";
import { getDataSource } from "@/lib/db";

export const reportError = async (raw: RawError): Promise<void> => {
  const { dataSource } = await getDataSource();
  await recordViaIntake(fromDataSource(dataSource), "ims", raw);
};

export const serverErrorLog = createServerErrorLog({ report: reportError });
