"use client";
import { mediaHref } from "@/components/backend/labels";
import { BottomSheet, iconSize } from "@/components/ui";
import { mediaFileOptions } from "@/lib/api/queries";
import { useQuery } from "@tanstack/react-query";
import {
  Download,
  ExternalLink,
  Eye,
  FileText,
  LoaderCircle,
} from "lucide-react";
import Image from "next/image";
import { useState } from "react";

type DocumentPreviewProps = {
  /** Go media URL of the document. */
  url: string;
  /** Accessible name, such as "Documento 1". */
  label: string;
  /** Original file name reported by Go, when known. */
  filename?: string | null;
  /** File size in bytes reported by Go, when known. */
  byteSize?: number | null;
};

const ICON_BUTTON =
  "grid size-9 shrink-0 place-items-center rounded-full hover:bg-secondary focus-visible:outline-2 focus-visible:outline-accent-tertiary";

const FILE_SIZE_UNITS = ["byte", "kilobyte", "megabyte"] as const;

/** Human-readable file size in pt-BR, e.g. "1,2 MB". */
export function formatFileSize(bytes: number): string {
  let value = bytes;
  let unit = 0;
  while (value >= 1024 && unit < FILE_SIZE_UNITS.length - 1) {
    value /= 1024;
    unit += 1;
  }
  return new Intl.NumberFormat("pt-BR", {
    style: "unit",
    unit: FILE_SIZE_UNITS[unit],
    unitDisplay: "short",
    maximumFractionDigits: unit === 0 ? 0 : 1,
  }).format(value);
}

/** Opens downloaded bytes in a new tab without triggering Go's attachment download. */
function openInNewTab(blob: Blob) {
  const objectUrl = URL.createObjectURL(blob);
  window.open(objectUrl, "_blank", "noopener");
  // The new tab reads the bytes right away; release them afterwards.
  setTimeout(() => URL.revokeObjectURL(objectUrl), 60_000);
}

/**
 * Document row that downloads nothing until the viewer asks for a preview.
 * Without a size from Go, the size appears once a preview has read the bytes.
 */
export function DocumentPreview({
  url,
  label,
  filename,
  byteSize,
}: DocumentPreviewProps) {
  const href = mediaHref(url);
  const [isOpen, setIsOpen] = useState(false);
  // Reads the cache only: the request starts when the preview opens.
  const cached = useQuery({ ...mediaFileOptions(href), enabled: false });
  const size = byteSize ?? cached.data?.size;
  const details = [filename, size === undefined ? null : formatFileSize(size)]
    .filter(Boolean)
    .join(" · ");

  return (
    <>
      <div className="flex items-center gap-3 rounded-xl border border-border-light p-3">
        <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-secondary">
          <FileText
            className={`${iconSize.lg} text-accent-tertiary`}
            aria-hidden="true"
          />
        </span>
        <span className="flex min-w-0 flex-1 flex-col">
          <span className="text-sm font-bold">{label}</span>
          {details ? (
            <span className="truncate text-xs text-neutral-600">{details}</span>
          ) : null}
        </span>
        <button
          type="button"
          onClick={() => setIsOpen(true)}
          aria-label={`Visualizar ${label}`}
          className={ICON_BUTTON}
        >
          <Eye className={iconSize.md} aria-hidden="true" />
        </button>
        <a
          href={href}
          download
          aria-label={`Baixar ${label}`}
          className={ICON_BUTTON}
        >
          <Download className={iconSize.md} aria-hidden="true" />
        </a>
      </div>
      {isOpen ? (
        <BottomSheet title={label} onClose={() => setIsOpen(false)}>
          <DocumentPreviewContent href={href} label={label} />
        </BottomSheet>
      ) : null}
    </>
  );
}

type DocumentPreviewContentProps = { href: string; label: string };

/**
 * Go serves documents as attachments, so the bytes are read through the proxy
 * to learn their type; PDFs are framed from a local object URL while images
 * load directly from the browser cache.
 */
function DocumentPreviewContent({ href, label }: DocumentPreviewContentProps) {
  const query = useQuery(mediaFileOptions(href));
  const blob = query.data;
  const type = blob?.type ?? "";
  const isImage = type.startsWith("image/");
  const isPdf = type === "application/pdf";

  return (
    <div className="flex flex-col gap-3">
      <div className="flex min-h-64 items-center justify-center overflow-hidden rounded-xl bg-neutral-50">
        {query.isPending ? (
          <span role="status">
            <LoaderCircle
              className="size-8 text-neutral-400 motion-safe:animate-spin"
              aria-hidden="true"
            />
            <span className="sr-only">Carregando {label}...</span>
          </span>
        ) : query.isError ? (
          <p role="alert" className="p-4 text-center text-sm text-neutral-600">
            {query.error.message}
          </p>
        ) : blob && isImage ? (
          // Image tags ignore Go's attachment header.
          <span className="relative block h-[60dvh] w-full">
            <Image
              src={href}
              alt={label}
              fill
              unoptimized
              sizes="(max-width: 512px) 100vw, 512px"
              className="object-contain"
            />
          </span>
        ) : blob && isPdf ? (
          <iframe
            ref={(node) => {
              if (!node) return;
              const objectUrl = URL.createObjectURL(blob);
              node.src = objectUrl;
              return () => URL.revokeObjectURL(objectUrl);
            }}
            title={label}
            className="h-[60dvh] w-full border-0 bg-white"
          />
        ) : (
          <p className="flex flex-col items-center gap-2 p-4 text-center text-sm text-neutral-600">
            <FileText className={iconSize.lg} aria-hidden="true" />
            Pré-visualização indisponível para este formato.
          </p>
        )}
      </div>
      {blob ? (
        <div className="flex items-center gap-2 text-sm">
          <span className="flex-1 text-neutral-600">
            {formatFileSize(blob.size)}
          </span>
          {isImage || isPdf ? (
            <button
              type="button"
              onClick={() => openInNewTab(blob)}
              aria-label={`Abrir ${label} em nova aba`}
              className={ICON_BUTTON}
            >
              <ExternalLink className={iconSize.md} aria-hidden="true" />
            </button>
          ) : null}
          <a
            href={href}
            download
            aria-label={`Baixar ${label}`}
            className={ICON_BUTTON}
          >
            <Download className={iconSize.md} aria-hidden="true" />
          </a>
        </div>
      ) : null}
    </div>
  );
}
