"use client";

import { mediaHref } from "@/components/backend/labels";
import { QueryStatus } from "@/components/backend/query-status";
import { Button, EmptyState, LoadingState } from "@/components/ui";
import { animalQueries } from "@/lib/api/animals";
import { animalOptions } from "@/lib/api/queries";
import type { ListAvailableAnimalsRow } from "@/lib/backend/contracts";
import { useInfiniteQuery, useQuery } from "@tanstack/react-query";
import { PawPrint } from "lucide-react";
import Image from "next/image";
import Link from "next/link";

type OrganizationAnimalGridProps = { organizationId: string };

/** Available animals of one organization as a photo grid linking to each pet. */
export function OrganizationAnimalGrid({
  organizationId,
}: OrganizationAnimalGridProps) {
  const query = useInfiniteQuery(animalQueries.byOrganization(organizationId));
  const animals = query.data?.pages.flatMap((page) => page.items) ?? [];
  const total = query.data?.pages[0]?.page.total ?? 0;

  return (
    <section aria-label="Animais para adoção" className="flex flex-1 flex-col">
      <QueryStatus query={query} hasPendingText={false} />
      {query.isPending ? <LoadingState /> : null}
      {query.data && animals.length === 0 ? (
        <EmptyState icon={PawPrint}>
          Nenhum animal disponível para adoção no momento.
        </EmptyState>
      ) : null}
      {total > 0 ? (
        <p className="pb-3 text-sm text-neutral-600">
          {total === 1
            ? "1 animal para adoção"
            : `${total.toLocaleString("pt-BR")} animais para adoção`}
        </p>
      ) : null}
      <ul className="-mx-4 grid grid-cols-3 gap-0.5">
        {animals.map((animal) => (
          <AnimalTile key={animal.id} animal={animal} />
        ))}
      </ul>
      {query.hasNextPage ? (
        <Button
          variant="outline"
          className="mt-4"
          loading={query.isFetchingNextPage}
          onClick={() => void query.fetchNextPage()}
        >
          Carregar mais animais
        </Button>
      ) : null}
    </section>
  );
}

type AnimalTileProps = { animal: ListAvailableAnimalsRow };

function AnimalTile({ animal }: AnimalTileProps) {
  // Discovery rows carry no images; the detail shares the pet page's cache.
  const detail = useQuery(animalOptions(animal.id));
  const image = detail.data?.images.find(
    (item) =>
      item.moderationStatus === "approved" &&
      /^https?:\/\//.test(item.storageKey),
  );
  return (
    <li className="min-w-0">
      <Link
        href={`/pets/${encodeURIComponent(animal.id)}`}
        className="group relative block aspect-square overflow-hidden bg-secondary focus-visible:z-10 focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-accent-tertiary"
      >
        {image ? (
          <Image
            unoptimized
            src={mediaHref(image.storageKey)}
            alt=""
            fill
            sizes="(max-width: 512px) 33vw, 170px"
            className="object-cover"
          />
        ) : (
          <span className="flex size-full items-center justify-center text-neutral-400">
            <PawPrint
              className="size-8"
              strokeWidth={1.75}
              aria-hidden="true"
            />
          </span>
        )}
        <span className="absolute inset-x-0 bottom-0 truncate bg-linear-to-t from-black/60 to-transparent px-2 pt-6 pb-1.5 text-xs font-bold text-white">
          {animal.name}
        </span>
      </Link>
    </li>
  );
}
