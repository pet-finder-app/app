import { Badge, iconSize, type BadgeTone } from "@/components/ui";
import {
  Ban,
  Check,
  CircleHelp,
  ClipboardList,
  HeartCrack,
  MessageCircleQuestion,
  PartyPopper,
  Send,
  type LucideIcon,
} from "lucide-react";
import { APPLICATION_STATUS_LABELS } from "./labels";

const STATUS_BADGES: Record<string, { tone: BadgeTone; icon: LucideIcon }> = {
  submitted: { tone: "info", icon: Send },
  screening: { tone: "info", icon: ClipboardList },
  more_information_requested: { tone: "warning", icon: MessageCircleQuestion },
  approved: { tone: "success", icon: Check },
  rejected: { tone: "danger", icon: Ban },
  withdrawn: { tone: "danger", icon: HeartCrack },
  completed: { tone: "success", icon: PartyPopper },
  cancelled: { tone: "danger", icon: Ban },
};

type ApplicationStatusBadgeProps = { status: string; size?: "sm" | "md" };

/** Adoption request status as a colored badge with an icon. */
export function ApplicationStatusBadge({
  status,
  size = "md",
}: ApplicationStatusBadgeProps) {
  const badge = STATUS_BADGES[status] ?? { tone: "outline", icon: CircleHelp };
  const Icon = badge.icon;
  return (
    <Badge tone={badge.tone} size={size}>
      <Icon className={iconSize.sm} aria-hidden="true" />
      {APPLICATION_STATUS_LABELS[status] ?? "Situação não informada"}
    </Badge>
  );
}
