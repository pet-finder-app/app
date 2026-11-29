"use client";
import { formatDate } from "@/components/backend/labels";
import { QueryStatus } from "@/components/backend/query-status";
import { BottomSheet, Button, iconSize } from "@/components/ui";
import { mutationKeys } from "@/lib/api/keys";
import { verificationQueueOptions } from "@/lib/api/queries";
import { useIsMutating, useQuery } from "@tanstack/react-query";
import { ArrowDownUp, ChevronRight } from "lucide-react";
import Link from "next/link";
import { useQueryStates } from "nuqs";
import { snapshotPortrait } from "./profile-snapshot";
import {
  serializeVerificationQueueParams,
  verificationQueueParams,
  type VerificationFilterStatus,
} from "./search-params";
import {
  VerificationStatusBadge,
  VerificationSubject,
  VerificationThumbnail,
} from "./verification-badges";
import { VerificationReview } from "./verification-review";

const FILTERS: { value: VerificationFilterStatus; label: string }[] = [
  { value: "submitted", label: "Aguardando análise" },
  { value: "under_review", label: "Em análise" },
  { value: "approved", label: "Aprovadas" },
  { value: "rejected", label: "Recusadas" },
];

export function VerificationQueue() {
  const [{ status, sort, review }, setParams] = useQueryStates(
    verificationQueueParams,
  );
  const isReviewing =
    useIsMutating({ mutationKey: mutationKeys.verification("review") }) > 0;
  const query = useQuery(verificationQueueOptions(status ?? "", sort));
  return (
    <>
      <div
        role="group"
        aria-label="Situação"
        className="-mx-4 flex [scrollbar-width:none] gap-2 overflow-x-auto px-4"
      >
        {FILTERS.map((filter) => (
          <Button
            key={filter.value}
            variant="filter"
            size="sm"
            aria-pressed={status === filter.value}
            data-selected={status === filter.value}
            onClick={() =>
              void setParams({
                status: status === filter.value ? null : filter.value,
              })
            }
            className="shrink-0 data-[selected=true]:font-bold"
          >
            {filter.label}
          </Button>
        ))}
      </div>
      <Button
        variant="outline"
        size="sm"
        className="self-start"
        onClick={() =>
          void setParams({ sort: sort === "oldest" ? null : "oldest" })
        }
      >
        <ArrowDownUp className={iconSize.sm} aria-hidden="true" />
        {sort === "newest" ? "Mais recentes primeiro" : "Mais antigas primeiro"}
      </Button>
      <QueryStatus query={query} />
      {query.data && query.data.items.length === 0 ? (
        <p>
          {status === null
            ? "Nenhuma verificação enviada."
            : "Nenhuma verificação nesta situação."}
        </p>
      ) : null}
      <ul className="flex flex-col gap-2">
        {query.data?.items.map((item) => (
          <li key={item.verification.id}>
            <Link
              href={serializeVerificationQueueParams("/admin/verifications", {
                status,
                sort,
                review: item.verification.id,
              })}
              scroll={false}
              onClick={(event) => {
                // Keep modified clicks (new tab/window) as regular links.
                if (
                  event.button !== 0 ||
                  event.metaKey ||
                  event.ctrlKey ||
                  event.shiftKey ||
                  event.altKey
                )
                  return;
                // A shallow URL update opens the sheet without a server round trip.
                event.preventDefault();
                void setParams({ review: item.verification.id });
              }}
              className="flex items-center gap-3 rounded-xl border border-border-light p-3"
            >
              <VerificationThumbnail
                portrait={snapshotPortrait(item.profile)}
                isOrganization={Boolean(item.organizationId)}
              />
              <span className="flex min-w-0 flex-1 flex-col gap-1">
                <VerificationSubject
                  name={item.displayName}
                  isOrganization={Boolean(item.organizationId)}
                />
                <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
                  <VerificationStatusBadge status={item.verification.status} />
                  <span className="text-xs text-neutral-600">
                    {formatDate(item.verification.createdAt)}
                  </span>
                </span>
              </span>
              <ChevronRight
                className={`${iconSize.md} shrink-0 text-neutral-400`}
                aria-hidden="true"
              />
            </Link>
          </li>
        ))}
      </ul>
      {review ? (
        <BottomSheet
          title="Analisar verificação"
          isBusy={isReviewing}
          onClose={() => void setParams({ review: null })}
        >
          <VerificationReview id={review} />
        </BottomSheet>
      ) : null}
    </>
  );
}
