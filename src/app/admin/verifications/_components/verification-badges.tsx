import {
  mediaHref,
  SUBMISSION_STATUS_LABELS,
} from "@/components/backend/labels";
import { Badge, iconSize, type BadgeTone } from "@/components/ui";
import {
  Building2,
  CircleCheck,
  CircleX,
  Clock,
  ScanSearch,
  UserRound,
  type LucideIcon,
} from "lucide-react";
import Image from "next/image";

const STATUS_BADGES: Record<string, { tone: BadgeTone; icon: LucideIcon }> = {
  submitted: { tone: "warning", icon: Clock },
  under_review: { tone: "info", icon: ScanSearch },
  approved: { tone: "success", icon: CircleCheck },
  rejected: { tone: "danger", icon: CircleX },
};

type VerificationStatusBadgeProps = { status: string };

export function VerificationStatusBadge({
  status,
}: VerificationStatusBadgeProps) {
  const badge = STATUS_BADGES[status] ?? { tone: "outline", icon: Clock };
  const Icon = badge.icon;
  return (
    <Badge size="sm" tone={badge.tone}>
      <Icon className={iconSize.sm} aria-hidden="true" />
      {SUBMISSION_STATUS_LABELS[status] ?? status}
    </Badge>
  );
}

type VerificationThumbnailProps = {
  portrait: string | null;
  isOrganization: boolean;
};

export function VerificationThumbnail({
  portrait,
  isOrganization,
}: VerificationThumbnailProps) {
  const Icon = isOrganization ? Building2 : UserRound;
  return (
    <span className="relative grid size-10 shrink-0 place-items-center overflow-hidden rounded-lg bg-secondary">
      {portrait ? (
        <Image
          src={mediaHref(portrait)}
          alt=""
          fill
          unoptimized
          sizes="40px"
          className="object-cover"
        />
      ) : (
        <Icon className={iconSize.lg} aria-hidden="true" />
      )}
    </span>
  );
}

type VerificationSubjectProps = {
  name: string;
  isOrganization: boolean;
};

/** Name of the person or organization, with an icon telling the two apart. */
export function VerificationSubject({
  name,
  isOrganization,
}: VerificationSubjectProps) {
  const Icon = isOrganization ? Building2 : UserRound;
  const type = isOrganization ? "Organização" : "Pessoa";
  return (
    <span className="flex min-w-0 items-center gap-1.5 font-bold">
      <Icon
        className={`${iconSize.md} shrink-0 text-accent-tertiary`}
        aria-label={type}
        role="img"
      />
      <span className="truncate">{name.trim() || type}</span>
    </span>
  );
}
