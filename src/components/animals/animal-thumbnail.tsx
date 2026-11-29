"use client";

import { mediaHref } from "@/components/backend/labels";
import { cn } from "@/components/ui";
import { animalOptions } from "@/lib/api/queries";
import { useQuery } from "@tanstack/react-query";
import { PawPrint } from "lucide-react";
import Image from "next/image";

type AnimalThumbnailProps = {
  animalId: string;
  /** Size and shape; defaults to a 48px rounded square. */
  className?: string;
  /** Rendered width for the image loader, such as "56px". */
  sizes?: string;
};

/**
 * First approved photo of an animal, or a paw placeholder. Go's list rows
 * carry no images, so it reads the (cached) animal detail.
 */
export function AnimalThumbnail({
  animalId,
  className = "size-12 rounded-xl",
  sizes = "48px",
}: AnimalThumbnailProps) {
  const detail = useQuery(animalOptions(animalId));
  const image = detail.data?.images.find(
    (item) =>
      item.moderationStatus === "approved" &&
      /^https?:\/\//.test(item.storageKey),
  );
  return (
    <span
      className={cn(
        "relative flex shrink-0 items-center justify-center overflow-hidden bg-secondary text-neutral-400",
        className,
      )}
    >
      {image ? (
        <Image
          unoptimized
          src={mediaHref(image.storageKey)}
          alt=""
          fill
          sizes={sizes}
          className="object-cover"
        />
      ) : (
        <PawPrint className="size-5" aria-hidden="true" />
      )}
    </span>
  );
}
