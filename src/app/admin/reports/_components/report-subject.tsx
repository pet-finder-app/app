"use client";
import {
  LIFECYCLE_STATUS_LABELS,
  speciesLabel,
} from "@/components/animals/animal-labels";
import { AnimalThumbnail } from "@/components/animals/animal-thumbnail";
import { postOptions } from "@/lib/api/community";
import { animalOptions, organizationOptions } from "@/lib/api/queries";
import { useQuery } from "@tanstack/react-query";
import {
  Building2,
  ChevronRight,
  ClipboardList,
  MessageCircle,
  MessageSquare,
  Newspaper,
  type LucideIcon,
} from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import type { ReportSubject } from "./report-labels";

const PRIVATE_ICONS: Record<string, LucideIcon> = {
  message: MessageSquare,
  conversation: MessageCircle,
  application: ClipboardList,
};

type SubjectRowProps = {
  href: string | null;
  media: ReactNode;
  title: ReactNode;
  description: string;
  /** Extra line, such as the responsible ONG and its city. */
  detail?: string | null;
};

function SubjectRow({
  href,
  media,
  title,
  description,
  detail,
}: SubjectRowProps) {
  const content = (
    <>
      {media}
      <span className="min-w-0 flex-1">
        <span className="block truncate font-semibold">{title}</span>
        <span className="block text-sm text-neutral-600">{description}</span>
        {detail ? (
          <span className="block truncate text-sm text-neutral-600">
            {detail}
          </span>
        ) : null}
      </span>
      {href ? (
        <ChevronRight
          className="size-5 shrink-0 text-neutral-600"
          aria-hidden="true"
        />
      ) : null}
    </>
  );
  const className = "flex items-center gap-3 rounded-2xl p-2";
  return href ? (
    <Link
      href={href}
      className={`${className} hover:bg-secondary focus-visible:outline-2 focus-visible:outline-accent-tertiary`}
    >
      {content}
    </Link>
  ) : (
    <div className={className}>{content}</div>
  );
}

function placeLabel(city?: string | null, state?: string | null) {
  if (!city) return null;
  return state ? `${city}/${state}` : city;
}

function AnimalSubject({ subject }: { subject: ReportSubject }) {
  const query = useQuery(animalOptions(subject.id));
  const animal = query.data?.animal;
  const organizationId = animal?.responsibleOrganizationId ?? "";
  const organizationQuery = useQuery({
    ...organizationOptions(organizationId),
    enabled: Boolean(organizationId),
  });
  const organization = organizationQuery.data;
  const place =
    placeLabel(organization?.location?.city, organization?.location?.state) ??
    placeLabel(animal?.city, animal?.stateCode);
  const owner = organizationId
    ? (organization?.name ??
      (organizationQuery.isPending ? "Carregando ONG…" : "ONG"))
    : "Anúncio particular";
  return (
    <SubjectRow
      href={subject.href}
      media={<AnimalThumbnail animalId={subject.id} />}
      title={animal?.name ?? (query.isPending ? "Carregando…" : "Animal")}
      description={
        animal
          ? `Animal · ${speciesLabel(animal.species)} · ${LIFECYCLE_STATUS_LABELS[animal.status] ?? animal.status}`
          : query.isError
            ? "Animal · não está mais visível publicamente"
            : "Animal"
      }
      detail={animal ? [owner, place].filter(Boolean).join(" · ") : null}
    />
  );
}

function OrganizationSubject({ subject }: { subject: ReportSubject }) {
  const query = useQuery(organizationOptions(subject.id));
  const organization = query.data;
  return (
    <SubjectRow
      href={subject.href}
      media={
        <span className="grid size-12 shrink-0 place-items-center rounded-full bg-secondary text-accent-tertiary">
          <Building2 className="size-5" aria-hidden="true" />
        </span>
      }
      title={organization?.name ?? (query.isPending ? "Carregando…" : "ONG")}
      description={[
        "ONG",
        placeLabel(organization?.location?.city, organization?.location?.state),
      ]
        .filter(Boolean)
        .join(" · ")}
    />
  );
}

function PostSubject({ subject }: { subject: ReportSubject }) {
  const query = useQuery(postOptions(subject.id));
  const post = query.data;
  return (
    <SubjectRow
      href={subject.href}
      media={
        <span className="grid size-12 shrink-0 place-items-center rounded-xl bg-secondary text-accent-tertiary">
          <Newspaper className="size-5" aria-hidden="true" />
        </span>
      }
      title={
        post?.body ??
        (query.isPending ? "Carregando…" : "Publicação indisponível")
      }
      description={
        post?.organizationName
          ? `Publicação de ${post.organizationName}`
          : "Publicação"
      }
    />
  );
}

/** A reported subject with its name and picture, linked when it is public. */
export function ReportSubjectItem({ subject }: { subject: ReportSubject }) {
  if (subject.kind === "animal") return <AnimalSubject subject={subject} />;
  if (subject.kind === "organization")
    return <OrganizationSubject subject={subject} />;
  if (subject.kind === "post") return <PostSubject subject={subject} />;
  const Icon = PRIVATE_ICONS[subject.kind] ?? MessageSquare;
  return (
    <SubjectRow
      href={null}
      media={
        <span className="grid size-12 shrink-0 place-items-center rounded-xl bg-neutral-100 text-neutral-600">
          <Icon className="size-5" aria-hidden="true" />
        </span>
      }
      title={subject.label}
      description="Registro privado do processo de adoção"
    />
  );
}
