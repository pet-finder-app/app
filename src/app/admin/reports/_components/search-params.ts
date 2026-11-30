import {
  createSerializer,
  parseAsString,
  parseAsStringLiteral,
} from "nuqs/server";

export const REPORT_FILTER_STATUSES = [
  "active",
  "open",
  "investigating",
  "closed",
] as const;
export type ReportFilterStatus = (typeof REPORT_FILTER_STATUSES)[number];

/** URL state of the report queue. */
export const reportQueueParams = {
  /** Which reports to list; reports still being handled by default. */
  status: parseAsStringLiteral(REPORT_FILTER_STATUSES).withDefault("active"),
  /** Report open in the review sheet. */
  report: parseAsString,
};

export const serializeReportQueueParams = createSerializer(reportQueueParams);
