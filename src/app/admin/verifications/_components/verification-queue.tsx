"use client";
import {
  formatDate,
  SUBMISSION_STATUS_LABELS,
} from "@/components/backend/labels";
import { QueryStatus } from "@/components/backend/query-status";
import { BottomSheet, Button } from "@/components/ui";
import { mutationKeys } from "@/lib/api/keys";
import { verificationQueueOptions } from "@/lib/api/queries";
import { useIsMutating, useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { useQueryStates } from "nuqs";
import {
  serializeVerificationQueueParams,
  verificationQueueParams,
  type VerificationFilterStatus,
} from "./search-params";
import { VerificationReview } from "./verification-review";

const FILTERS: { value: VerificationFilterStatus; label: string }[] = [
  { value: "submitted", label: "Aguardando análise" },
  { value: "under_review", label: "Em análise" },
  { value: "approved", label: "Aprovadas" },
  { value: "rejected", label: "Recusadas" },
];

export function VerificationQueue() {
  const [{ status, review }, setParams] = useQueryStates(
    verificationQueueParams,
  );
  const isReviewing =
    useIsMutating({ mutationKey: mutationKeys.verification("review") }) > 0;
  const query = useQuery(verificationQueueOptions(status ?? ""));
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
                review: item.verification.id,
              })}
              scroll={false}
              className="flex flex-col rounded-xl border border-border-light p-3"
            >
              <span className="font-bold">
                {item.organizationId ? "Organização" : "Pessoa"}
              </span>
              <span>
                {SUBMISSION_STATUS_LABELS[item.verification.status] ??
                  item.verification.status}{" "}
                · {formatDate(item.verification.createdAt)}
              </span>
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
