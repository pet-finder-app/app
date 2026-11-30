"use client";
import { formatDate } from "@/components/backend/labels";
import { QueryStatus } from "@/components/backend/query-status";
import {
  BottomSheet,
  Button,
  EmptyState,
  iconSize,
  LoadingState,
} from "@/components/ui";
import { mutationKeys } from "@/lib/api/keys";
import { reportQueueOptions } from "@/lib/api/queries";
import { useInfiniteQuery, useIsMutating } from "@tanstack/react-query";
import { ChevronRight, Flag } from "lucide-react";
import Link from "next/link";
import { useQueryStates } from "nuqs";
import { ReportBadges } from "./report-badges";
import { REPORT_CATEGORY_LABELS, reportSubjects } from "./report-labels";
import { ReportReview } from "./report-review";
import {
  reportQueueParams,
  serializeReportQueueParams,
  type ReportFilterStatus,
} from "./search-params";

const FILTERS: { value: ReportFilterStatus; label: string; empty: string }[] = [
  {
    value: "active",
    label: "Em andamento",
    empty: "Nenhuma denúncia aguardando análise.",
  },
  { value: "open", label: "Novas", empty: "Nenhuma denúncia nova." },
  {
    value: "investigating",
    label: "Em investigação",
    empty: "Nenhuma denúncia em investigação.",
  },
  {
    value: "closed",
    label: "Histórico",
    empty: "Nenhuma denúncia resolvida ou descartada.",
  },
];

/** Moderation reports for platform administrators, by status. */
export function ReportQueue() {
  const [{ report, status }, setParams] = useQueryStates(reportQueueParams);
  const isUpdating =
    useIsMutating({ mutationKey: mutationKeys.report("update") }) > 0;
  const query = useInfiniteQuery(reportQueueOptions(status));
  const filter = FILTERS.find((item) => item.value === status) ?? FILTERS[0];
  const items = query.data?.pages.flatMap((page) => page.items) ?? [];
  const total = query.data?.pages[0]?.page.total ?? 0;
  const selected = items.find((item) => item.id === report);

  return (
    <>
      <div
        role="group"
        aria-label="Situação"
        className="-mx-4 flex [scrollbar-width:none] gap-2 overflow-x-auto px-4"
      >
        {FILTERS.map((option) => (
          <Button
            key={option.value}
            variant="filter"
            size="sm"
            aria-pressed={status === option.value}
            data-selected={status === option.value}
            onClick={() =>
              void setParams({
                status: option.value === "active" ? null : option.value,
                report: null,
              })
            }
            className="shrink-0 data-[selected=true]:font-bold"
          >
            {option.label}
          </Button>
        ))}
      </div>
      <QueryStatus query={query} hasPendingText={false} />
      {query.isPending ? (
        <LoadingState label="Carregando denúncias..." />
      ) : null}
      {query.data && items.length === 0 ? (
        <EmptyState icon={Flag}>{filter.empty}</EmptyState>
      ) : null}
      {total > 0 ? (
        <p className="text-sm text-neutral-600">
          {total === 1
            ? "1 denúncia"
            : `${total.toLocaleString("pt-BR")} denúncias`}
        </p>
      ) : null}
      <ul className="flex flex-col gap-2">
        {items.map((item) => (
          <li key={item.id}>
            <Link
              href={serializeReportQueueParams("/admin/reports", {
                status,
                report: item.id,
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
                void setParams({ report: item.id });
              }}
              className="flex items-center gap-3 rounded-xl border border-border-light p-3"
            >
              <span className="flex min-w-0 flex-1 flex-col gap-1">
                <span className="font-bold">
                  {REPORT_CATEGORY_LABELS[item.category] ?? item.category}
                  <span className="font-normal text-neutral-600">
                    {" · "}
                    {reportSubjects(item)
                      .map((subject) => subject.label)
                      .join(", ")}
                  </span>
                </span>
                <span className="line-clamp-2 text-sm">{item.description}</span>
                <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
                  <ReportBadges status={item.status} priority={item.priority} />
                  <span className="text-xs text-neutral-600">
                    {item.reporterName} · {formatDate(item.createdAt)}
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
      {query.hasNextPage ? (
        <Button
          variant="outline"
          loading={query.isFetchingNextPage}
          onClick={() => void query.fetchNextPage()}
        >
          Carregar mais denúncias
        </Button>
      ) : null}
      {report ? (
        <BottomSheet
          title="Analisar denúncia"
          isBusy={isUpdating}
          onClose={() => void setParams({ report: null })}
        >
          <ReportReview id={report} reporterName={selected?.reporterName} />
        </BottomSheet>
      ) : null}
    </>
  );
}
