"use client";
import { mediaHref } from "@/components/backend/labels";
import { PhotoViewer } from "@/components/posts/photo-viewer";
import { cn } from "@/components/ui";
import Image from "next/image";
import { useState } from "react";

type SnapshotImageProps = {
  /** Go media URLs shown together in the viewer, such as a whole gallery. */
  urls: string[];
  /** Position of this thumbnail inside `urls`. */
  index?: number;
  /** Accessible names, one per URL. */
  labels: string[];
  /** Thumbnail pixel size, used for `sizes`. */
  size: number;
  className?: string;
};

/** Snapshot thumbnail that opens the full-screen photo viewer in place. */
export function SnapshotImage({
  urls,
  index = 0,
  labels,
  size,
  className,
}: SnapshotImageProps) {
  const [originRect, setOriginRect] = useState<DOMRect | null>(null);
  const href = mediaHref(urls[index] ?? "");
  const label = labels[index] ?? "Imagem";
  return (
    <>
      <button
        type="button"
        aria-haspopup="dialog"
        aria-label={`Ampliar ${label}`}
        onClick={(event) =>
          setOriginRect(event.currentTarget.getBoundingClientRect())
        }
        className={cn(
          "relative block shrink-0 cursor-zoom-in overflow-hidden focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-tertiary",
          className,
        )}
      >
        <Image
          src={href}
          alt=""
          fill
          unoptimized
          sizes={`${size}px`}
          className="object-cover"
        />
      </button>
      {originRect ? (
        <PhotoViewer
          photos={urls.map((url, position) => ({
            url: mediaHref(url),
            alt: labels[position] ?? "Imagem",
          }))}
          initialIndex={index}
          originRect={originRect}
          onClose={() => setOriginRect(null)}
        />
      ) : null}
    </>
  );
}
