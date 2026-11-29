"use client";

import { LIFECYCLE_STATUS_LABELS } from "@/components/animals/animal-labels";
import { AnimalThumbnail } from "@/components/animals/animal-thumbnail";
import {
  canReassignOrganization,
  ReassignOrganizationSheet,
} from "@/components/animals/reassign-organization-sheet";
import { Badge, Button, iconSize, LinkButton, Select } from "@/components/ui";
import { animalQueries, INVENTORY_STATUSES } from "@/lib/api/animals";
import { queryKeys } from "@/lib/api/keys";
import { nextPageParam } from "@/lib/api/pagination";
import type { Animal } from "@/lib/backend/contracts";
import { useInfiniteQuery, useQueryClient } from "@tanstack/react-query";
import { Pencil } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { z } from "zod";
import { AnimalSummarySheet } from "./animal-summary-sheet";
import { QueryStatus } from "./query-status";

const statusSchema = z.enum(["all", ...INVENTORY_STATUSES]);
type AnimalInventoryProps = {
  organizationId?: string;
  /** Advertiser inventory: enables reassignment of the caller's submissions. */
  userId?: string;
};

export function AnimalInventory({
  organizationId,
  userId,
}: AnimalInventoryProps) {
  const client = useQueryClient();
  const [status, setStatus] = useState<z.output<typeof statusSchema>>("all");
  const [reassigning, setReassigning] = useState<Animal | null>(null);
  const [previewing, setPreviewing] = useState<Animal | null>(null);
  const filter = status === "all" ? undefined : status;
  const query = useInfiniteQuery({
    queryKey: [...queryKeys.inventory(organizationId, filter), "pages"],
    initialPageParam: 1,
    queryFn: ({ pageParam }) =>
      client.fetchQuery(
        animalQueries.inventory(organizationId, filter, pageParam),
      ),
    getNextPageParam: nextPageParam,
  });
  const items = query.data?.pages.flatMap((page) => page.items) ?? [];
  const total = query.data?.pages.at(-1)?.page.total ?? 0;
  return (
    <>
      {organizationId ? (
        <Select
          id="inventory-status"
          label="Situação do animal"
          value={status}
          options={statusSchema.options.map((value) => ({
            value,
            label:
              value === "all"
                ? "Todas as situações"
                : LIFECYCLE_STATUS_LABELS[value],
          }))}
          onValueChange={(selected) => setStatus(statusSchema.parse(selected))}
        />
      ) : null}
      <QueryStatus query={query} />
      {query.data && !items.length ? <p>Nenhum animal encontrado.</p> : null}
      {items.length ? (
        <p className="text-sm text-neutral-600">
          {total === 1
            ? "1 animal"
            : `${total.toLocaleString("pt-BR")} animais`}
          {items.length < total
            ? ` · ${items.length.toLocaleString("pt-BR")} exibidos`
            : null}
        </p>
      ) : null}
      <ul className="flex flex-col gap-4">
        {items.map((animal) => (
          <li
            key={animal.id}
            className="flex min-w-0 flex-col gap-2 border-b border-border-light pb-4"
          >
            <div className="flex items-start gap-3">
              <AnimalThumbnail
                animalId={animal.id}
                className="size-14 rounded-full"
                sizes="56px"
              />
              <div className="flex min-w-0 flex-1 flex-col items-start gap-1">
                <h2 className="text-lg font-bold break-words">{animal.name}</h2>
                <Badge tone={animal.status === "archived" ? "outline" : "info"}>
                  {LIFECYCLE_STATUS_LABELS[animal.status] ??
                    "Situação não informada"}
                </Badge>
                <p className="text-sm text-neutral-600">
                  {animal.city} · {animal.stateCode}
                </p>
              </div>
              {animal.status === "archived" ? null : (
                <Link
                  href={`/ngo/pets/${animal.id}/edit`}
                  aria-label={`Editar ${animal.name}`}
                  className="grid size-11 shrink-0 place-items-center rounded-full border border-stone-300 bg-white text-neutral-900 hover:bg-neutral-50 focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none"
                >
                  <Pencil className={iconSize.md} aria-hidden="true" />
                </Link>
              )}
            </div>
            {animal.organizationReviewNotes ? (
              <p>Resposta da ONG: {animal.organizationReviewNotes}</p>
            ) : null}
            <div className="flex flex-wrap gap-2">
              <Button
                variant="outline"
                aria-haspopup="dialog"
                onClick={() => setPreviewing(animal)}
              >
                Ver animal
              </Button>
              {animal.status === "archived" ? (
                <LinkButton
                  variant="outline"
                  href={`/ngo/pets/${animal.id}/edit`}
                >
                  Ver histórico
                </LinkButton>
              ) : null}
              {organizationId ? (
                <LinkButton
                  variant="outline"
                  href={`/ngo/pets/${animal.id}/interested`}
                >
                  Interessados e pedidos
                </LinkButton>
              ) : null}
              {userId && canReassignOrganization(animal, userId) ? (
                <Button
                  variant="outline"
                  onClick={() => setReassigning(animal)}
                >
                  Trocar ONG
                </Button>
              ) : null}
            </div>
          </li>
        ))}
      </ul>
      {query.hasNextPage ? (
        <Button
          loading={query.isFetchingNextPage}
          onClick={() => void query.fetchNextPage()}
        >
          Carregar mais animais
        </Button>
      ) : null}
      {previewing ? (
        <AnimalSummarySheet
          animalId={previewing.id}
          animalName={previewing.name}
          onClose={() => setPreviewing(null)}
        />
      ) : null}
      {reassigning ? (
        <ReassignOrganizationSheet
          animal={reassigning}
          onClose={() => setReassigning(null)}
        />
      ) : null}
    </>
  );
}
