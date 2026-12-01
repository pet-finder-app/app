/** Report input mapped to the Go report contract at the API boundary. */
export type ReportTargetType =
  "pet" | "post" | "organization" | "conversation" | "application";

export type ContentReportInput = {
  targetType: ReportTargetType;
  targetId: string;
  reason: string;
};

/** Go's subject_type for each reportable target. */
export const REPORT_SUBJECT_TYPES: Record<ReportTargetType, string> = {
  pet: "animal",
  post: "post",
  organization: "organization",
  conversation: "conversation",
  application: "application",
};
