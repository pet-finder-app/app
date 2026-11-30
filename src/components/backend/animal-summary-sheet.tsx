"use client";

import { AnimalAttributesList } from "@/components/animals/animal-attributes-list";
import { LIFECYCLE_STATUS_LABELS } from "@/components/animals/animal-labels";
import { PostMediaCarousel } from "@/components/posts/post-media-carousel";
import {
  BottomSheet,
  LinkButton,
  LoadingState,
  iconSize,
} from "@/components/ui";
import { animalOptions } from "@/lib/api/queries";
import { useQuery } from "@tanstack/react-query";
import { ExternalLink, ImageOff, MapPin } from "lucide-react";
import { mediaHref } from "./labels";
import { QueryStatus } from "./query-status";

type AnimalSummarySheetProps = {
  animalId: string;
  animalName: string;
  onClose: () => void;
};

/** The animal of a request, read without leaving it; the full page stays one tap away. */
export function AnimalSummarySheet({
  animalId,
  animalName,
  onClose,
}: AnimalSummarySheetProps) {
  const query = useQuery(animalOptions(animalId));
  const data = query.data;
  const photos =
    data?.images
      .filter(
        (image) =>
          image.moderationStatus === "approved" &&
          /^https?:\/\//.test(image.storageKey),
      )
      .map((image) => ({
        url: mediaHref(image.storageKey),
        type: "image" as const,
      })) ?? [];
  const place = data
    ? [data.animal.city, data.animal.stateCode].filter(Boolean).join(" · ")
    : "";
  return (
    <BottomSheet
      title={data?.animal.name ?? animalName}
      onClose={onClose}
      footer={
        <LinkButton
          href={`/pets/${encodeURIComponent(animalId)}`}
          variant="outline"
          size="lg"
        >
          <ExternalLink className={iconSize.md} aria-hidden="true" />
          Abrir página do animal
        </LinkButton>
      }
    >
      <div className="flex flex-col gap-4 pb-2">
        {query.isPending ? <LoadingState /> : null}
        <QueryStatus query={query} hasPendingText={false} />
        {data ? (
          <>
            {/* The sheet's scroll area pads only 0.25rem; a wider bleed scrolls sideways. */}
            <div className="-mx-1 overflow-hidden rounded-2xl">
              {photos.length ? (
                <PostMediaCarousel
                  post={{ media: photos }}
                  petName={data.animal.name}
                  tone="bg-secondary"
                  edgeToEdge
                  showTag={false}
                />
              ) : (
                <div className="flex aspect-video flex-col items-center justify-center gap-2 bg-secondary text-sm text-neutral-600">
                  <ImageOff
                    className="size-8 text-neutral-400"
                    strokeWidth={1.75}
                    aria-hidden="true"
                  />
                  {data.images.some(
                    (image) =>
                      image.moderationStatus === "pending" && !image.removedAt,
                  )
                    ? "As fotos aguardam aprovação da ONG."
                    : "Este animal ainda não tem fotos."}
                </div>
              )}
            </div>
            <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-neutral-600">
              <span className="font-semibold text-neutral-900">
                {LIFECYCLE_STATUS_LABELS[data.animal.status] ??
                  "Situação não informada"}
              </span>
              {place ? (
                <span className="inline-flex items-center gap-1">
                  <MapPin className={iconSize.md} aria-hidden="true" />
                  {place}
                </span>
              ) : null}
            </p>
            {data.animal.description ? (
              <p className="text-sm leading-relaxed whitespace-pre-line">
                {data.animal.description}
              </p>
            ) : null}
            <AnimalAttributesList animal={data.animal} />
          </>
        ) : null}
      </div>
    </BottomSheet>
  );
}
