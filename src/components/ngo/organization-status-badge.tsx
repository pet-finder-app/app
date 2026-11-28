import { VERIFICATION_LABELS } from "@/components/backend/labels";
import { Badge, iconSize, type BadgeTone } from "@/components/ui";
import {
  BadgeCheck,
  Ban,
  CircleHelp,
  CircleX,
  Clock,
  type LucideIcon,
} from "lucide-react";

const STATUS_BADGES: Record<string, { tone: BadgeTone; icon: LucideIcon }> = {
  pending: { tone: "warning", icon: Clock },
  verified: { tone: "success", icon: BadgeCheck },
  rejected: { tone: "danger", icon: CircleX },
  suspended: { tone: "danger", icon: Ban },
};

type OrganizationStatusBadgeProps = { status: string };

/** Organization verification status as a colored badge. */
export function OrganizationStatusBadge({
  status,
}: OrganizationStatusBadgeProps) {
  const badge = STATUS_BADGES[status] ?? {
    tone: "outline",
    icon: CircleHelp,
  };
  const Icon = badge.icon;
  return (
    <Badge size="sm" tone={badge.tone}>
      <Icon className={iconSize.sm} aria-hidden="true" />
      {VERIFICATION_LABELS[status] ?? "Situação não informada"}
    </Badge>
  );
}
