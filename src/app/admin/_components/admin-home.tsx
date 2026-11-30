"use client";
import { QueryStatus } from "@/components/backend/query-status";
import { Badge, iconSize } from "@/components/ui";
import {
  reportQueueOptions,
  verificationQueueOptions,
} from "@/lib/api/queries";
import { useInfiniteQuery, useQuery } from "@tanstack/react-query";
import { ChevronRight, Flag, ShieldCheck, type LucideIcon } from "lucide-react";
import Link from "next/link";

type AdminAreaProps = {
  href: string;
  icon: LucideIcon;
  title: string;
  description: string;
  pending: number | undefined;
};

function AdminArea({
  href,
  icon: Icon,
  title,
  description,
  pending,
}: AdminAreaProps) {
  return (
    <li>
      <Link
        href={href}
        className="flex items-center gap-3 rounded-2xl border border-border-light p-4 hover:bg-primary-faint focus-visible:outline-2 focus-visible:outline-accent-tertiary"
      >
        <Icon
          className={`${iconSize.lg} shrink-0 text-accent-tertiary`}
          aria-hidden="true"
        />
        <span className="flex min-w-0 flex-1 flex-col">
          <span className="font-bold">{title}</span>
          <span className="text-sm text-neutral-600">{description}</span>
        </span>
        {pending === undefined ? null : (
          <Badge size="sm" tone={pending > 0 ? "warning" : "outline"}>
            {pending > 0
              ? `${pending.toLocaleString("pt-BR")} pendente${pending === 1 ? "" : "s"}`
              : "Em dia"}
          </Badge>
        )}
        <ChevronRight
          className="size-5 shrink-0 text-neutral-600"
          aria-hidden="true"
        />
      </Link>
    </li>
  );
}

/** Platform administration entry point with what is waiting for review. */
export function AdminHome() {
  const submitted = useQuery(verificationQueueOptions("submitted"));
  const underReview = useQuery(verificationQueueOptions("under_review"));
  const reports = useInfiniteQuery(reportQueueOptions("active"));
  const verifications =
    submitted.data && underReview.data
      ? submitted.data.page.total + underReview.data.page.total
      : undefined;
  return (
    <>
      <QueryStatus query={submitted} hasPendingText={false} />
      <QueryStatus query={reports} hasPendingText={false} />
      <ul className="flex flex-col gap-3">
        <AdminArea
          href="/admin/verifications"
          icon={ShieldCheck}
          title="Verificações"
          description="Documentos de pessoas e ONGs aguardando análise."
          pending={verifications}
        />
        <AdminArea
          href="/admin/reports"
          icon={Flag}
          title="Denúncias"
          description="Denúncias em andamento e histórico."
          pending={reports.data?.pages[0]?.page.total}
        />
      </ul>
    </>
  );
}
