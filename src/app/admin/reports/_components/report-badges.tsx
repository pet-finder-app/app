import { Badge } from "@/components/ui";
import {
  REPORT_PRIORITY_LABELS,
  REPORT_STATUS_LABELS,
  REPORT_STATUS_TONES,
} from "./report-labels";

type ReportBadgesProps = { status: string; priority: string };

/** Report status, plus its priority when it is above normal. */
export function ReportBadges({ status, priority }: ReportBadgesProps) {
  return (
    <>
      <Badge size="sm" tone={REPORT_STATUS_TONES[status] ?? "outline"}>
        {REPORT_STATUS_LABELS[status] ?? status}
      </Badge>
      {priority === "high" || priority === "urgent" ? (
        <Badge size="sm" tone="danger">
          {REPORT_PRIORITY_LABELS[priority]}
        </Badge>
      ) : null}
    </>
  );
}
