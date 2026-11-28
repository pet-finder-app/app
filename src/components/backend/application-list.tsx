"use client";
import { Button, EmptyState, LoadingState } from "@/components/ui";
import { hasNextPage, pageCount } from "@/lib/api/pagination";
import { applicationsOptions } from "@/lib/api/queries";
import { useQuery } from "@tanstack/react-query";
import { ChevronRight, ClipboardList, PawPrint } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { ApplicationStatusBadge } from "./application-status-badge";
import { servedImageHref } from "./labels";
import { PersonAvatar } from "./person-avatar";
import { QueryStatus } from "./query-status";
import { VerifiedBadge } from "./verified-badge";

const dateFormat = new Intl.DateTimeFormat("pt-BR", { dateStyle: "medium" });

export function ApplicationList({
  organizationId,
  animalId,
}: {
  organizationId?: string;
  animalId?: string;
}) {
  const [page, setPage] = useState(1);
  const query = useQuery(
    applicationsOptions(organizationId, page, { animalId }),
  );
  const meta = query.data?.page;
  const pages = meta ? pageCount(meta) : 1;
  return (
    <>
      <QueryStatus query={query} hasPendingText={false} />
      {query.isPending ? <LoadingState /> : null}
      {query.data && !query.data.items.length ? (
        <EmptyState icon={ClipboardList} hidesPageTitle>
          Nenhum pedido de adoção encontrado.
        </EmptyState>
      ) : null}
      {meta && meta.total ? (
        <p className="text-sm text-neutral-600">
          {meta.total === 1 ? "1 pedido · " : `${meta.total} pedidos · `}
          Página {meta.page} de {pages}
        </p>
      ) : null}
      <ul className="-mx-4 flex flex-col divide-y divide-border-light border-y border-border-light">
        {query.data?.items.map((item) => {
          const photo = servedImageHref(item.animalPhotoUrl);
          return (
            <li key={item.id}>
              <Link
                href={`${organizationId ? "/ngo/adoptions" : "/adopter/adoptions"}/${item.id}`}
                className="flex items-center gap-3 px-4 py-3 hover:bg-primary-faint focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent-tertiary"
              >
                <span className="relative shrink-0">
                  <span className="relative flex size-16 items-center justify-center overflow-hidden rounded-2xl bg-secondary text-neutral-400">
                    {photo ? (
                      <Image
                        unoptimized
                        src={photo}
                        alt=""
                        fill
                        sizes="64px"
                        className="object-cover"
                      />
                    ) : (
                      <PawPrint className="size-6" aria-hidden="true" />
                    )}
                  </span>
                  {"adopterName" in item ? (
                    <span className="absolute -right-1.5 -bottom-1.5 rounded-full ring-2 ring-white">
                      <PersonAvatar
                        url={item.adopterAvatarUrl}
                        className="size-7"
                      />
                    </span>
                  ) : null}
                </span>
                <span className="flex min-w-0 flex-1 flex-col gap-1">
                  <span className="truncate font-bold">{item.animalName}</span>
                  <span className="flex min-w-0 items-center gap-1.5 text-sm text-neutral-600">
                    <span className="truncate">
                      {"adopterName" in item
                        ? item.adopterName
                        : item.organizationName}
                    </span>
                    {"adopterName" in item ? (
                      <VerifiedBadge
                        status={item.adopterVerificationStatus}
                        isIconOnly
                      />
                    ) : null}
                  </span>
                  <span className="flex flex-wrap items-center gap-2">
                    <ApplicationStatusBadge status={item.status} size="sm" />
                    {item.createdAt ? (
                      <time
                        dateTime={item.createdAt}
                        className="text-xs text-neutral-600"
                      >
                        {dateFormat.format(new Date(item.createdAt))}
                      </time>
                    ) : null}
                  </span>
                </span>
                <ChevronRight
                  className="size-5 shrink-0 text-neutral-600"
                  aria-hidden="true"
                />
              </Link>
            </li>
          );
        })}
      </ul>
      {pages > 1 || page > 1 ? (
        <div className="flex gap-3">
          <Button
            variant="outline"
            disabled={page === 1 || query.isFetching}
            onClick={() => setPage(page - 1)}
          >
            Anterior
          </Button>
          <Button
            variant="outline"
            disabled={query.isFetching || !meta || !hasNextPage(meta)}
            onClick={() => setPage(page + 1)}
          >
            Próxima
          </Button>
        </div>
      ) : null}
    </>
  );
}
