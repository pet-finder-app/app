"use client";
import { QueryStatus } from "@/components/backend/query-status";
import { LoadingState } from "@/components/ui";
import type { AnimalSpecies } from "@/lib/api/animals";
import { useAnimalsFeed } from "@/lib/api/use-animals-feed";
import { useState } from "react";
import type { FeedFilterState } from "./feed-query";
import { HomeFeed } from "./home-feed";

type AnimalsFeedProps = {
  initialFilters?: FeedFilterState;
  initialPostId?: string | null;
};
export function AnimalsFeed({
  initialFilters,
  initialPostId,
}: AnimalsFeedProps) {
  const [species, setSpecies] = useState<AnimalSpecies | null>(
    initialFilters?.species ?? null,
  );
  const { items, query, preferences, location, coordinates } = useAnimalsFeed(
    "discover",
    species,
  );
  return (
    <>
      {/* The page is full-bleed; status and paging controls keep gutters. */}
      <div className="flex flex-col gap-4 px-4 empty:hidden">
        <QueryStatus query={query} hasPendingText={false} />
        <QueryStatus query={preferences} hasPendingText={false} />
      </div>
      {query.isPending ? <LoadingState /> : null}
      {query.data ? (
        <HomeFeed
          items={items}
          isLocationActive={Boolean(coordinates)}
          isLocationEnabled={
            location.data?.enabled ?? initialFilters?.locationEnabled ?? true
          }
          initialFilters={initialFilters}
          initialPostId={initialPostId}
          species={species}
          onSpeciesChange={setSpecies}
          isUpdating={query.isPlaceholderData}
          hasNextPage={query.hasNextPage}
          isFetchingNextPage={query.isFetchingNextPage}
          isFetchNextPageError={query.isFetchNextPageError}
          onLoadMore={() => void query.fetchNextPage()}
        />
      ) : null}
    </>
  );
}
