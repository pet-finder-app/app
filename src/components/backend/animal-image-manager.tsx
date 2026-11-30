"use client";

import {
  Badge,
  cn,
  FormError,
  iconSize,
  pressSoft,
  type BadgeTone,
} from "@/components/ui";
import { animalMutations } from "@/lib/api/animals";
import { apiMutations, IMAGE_TYPES } from "@/lib/api/mutations";
import { membersOptions } from "@/lib/api/queries";
import type {
  AnimalDetailResponse,
  UserResponse,
} from "@/lib/backend/contracts";
import { useMutation, useQuery } from "@tanstack/react-query";
import {
  Ban,
  Check,
  Clock,
  ImageOff,
  Loader2,
  Plus,
  Trash2,
  Upload,
  type LucideIcon,
} from "lucide-react";
import Image from "next/image";
import { useRef, useState, type ChangeEvent, type DragEvent } from "react";
import { mediaHref } from "./labels";
import { QueryStatus } from "./query-status";

type AnimalImageManagerProps = {
  data: AnimalDetailResponse;
  user: UserResponse;
  selectedOrganizationId?: string;
};

const MODERATION_BADGES: Record<
  string,
  { label: string; tone: BadgeTone; icon: LucideIcon }
> = {
  // Approved photos need no badge: they are simply in the gallery.
  pending: { label: "Aguardando aprovação", tone: "warning", icon: Clock },
  rejected: { label: "Recusada", tone: "danger", icon: Ban },
};

const UPLOAD_INPUT_ID = "animal-image-upload";
const UPLOAD_HINT_ID = "animal-image-upload-hint";

const tileButtonClass =
  "flex size-8 items-center justify-center rounded-full focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none disabled:opacity-60";

export function AnimalImageManager({
  data,
  user,
  selectedOrganizationId,
}: AnimalImageManagerProps) {
  const organizationId = data.animal.responsibleOrganizationId;
  const shouldCheckMembership = Boolean(
    organizationId &&
    (organizationId === selectedOrganizationId || user.roles.includes("admin")),
  );
  const members = useQuery({
    ...membersOptions(organizationId ?? ""),
    enabled: shouldCheckMembership,
  });
  const moderate = useMutation(apiMutations.moderateImage());
  const remove = useMutation(apiMutations.removeImage());
  const upload = useMutation(animalMutations.uploadImage());
  const [isUploading, setIsUploading] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  // Child elements fire their own enter/leave events; count them to avoid flicker.
  const dragDepthRef = useRef(0);
  const isChanging = moderate.isPending || remove.isPending;
  const busyImageId = moderate.isPending
    ? moderate.variables.imageId
    : remove.isPending
      ? remove.variables.imageId
      : null;
  const canModerate =
    user.roles.includes("admin") ||
    members.data?.items.some(
      (member) =>
        member.userId === user.id &&
        member.status === "active" &&
        member.canPublishAnimals,
    );

  async function uploadFiles(files: File[]) {
    if (!files.length || isUploading) return;
    setIsUploading(true);
    const firstPosition = data.images.length;
    try {
      // One at a time so positions follow the chosen order; the first failure stops the batch.
      for (const [offset, file] of files.entries())
        await upload.mutateAsync({
          id: data.animal.id,
          file,
          altText: data.animal.name,
          position: firstPosition + offset,
        });
    } catch {
      // The mutation error is rendered below the grid.
    } finally {
      setIsUploading(false);
    }
  }

  function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    const files = Array.from(event.target.files ?? []);
    event.target.value = "";
    void uploadFiles(files);
  }

  function hasFiles(event: DragEvent) {
    return event.dataTransfer.types.includes("Files");
  }

  function handleDragEnter(event: DragEvent<HTMLDivElement>) {
    if (!hasFiles(event)) return;
    event.preventDefault();
    dragDepthRef.current += 1;
    setIsDragging(true);
  }

  function handleDragOver(event: DragEvent<HTMLDivElement>) {
    if (!hasFiles(event)) return;
    event.preventDefault();
    event.dataTransfer.dropEffect = isUploading ? "none" : "copy";
  }

  function handleDragLeave(event: DragEvent<HTMLDivElement>) {
    if (!hasFiles(event)) return;
    dragDepthRef.current = Math.max(0, dragDepthRef.current - 1);
    if (dragDepthRef.current === 0) setIsDragging(false);
  }

  function handleDrop(event: DragEvent<HTMLDivElement>) {
    if (!hasFiles(event)) return;
    event.preventDefault();
    dragDepthRef.current = 0;
    setIsDragging(false);
    void uploadFiles(Array.from(event.dataTransfer.files));
  }

  function handleModerate(imageId: string, decision: "approved" | "rejected") {
    moderate.mutate({ id: data.animal.id, imageId, decision });
  }

  return (
    <section
      aria-labelledby="animal-images-title"
      className="flex flex-col gap-3 border-t border-border-light pt-4"
    >
      <h2 id="animal-images-title" className="text-lg font-bold">
        Fotos do animal
      </h2>
      {shouldCheckMembership ? <QueryStatus query={members} /> : null}
      <div
        data-dragging={isDragging || undefined}
        onDragEnter={handleDragEnter}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        className="relative -m-1.5 rounded-2xl border-2 border-dashed border-transparent p-1 transition-colors data-dragging:border-accent-tertiary data-dragging:bg-primary-faint motion-reduce:transition-none"
      >
        <ul className="grid grid-cols-3 gap-2">
          {data.images.map((image, index) => {
            const badge = MODERATION_BADGES[image.moderationStatus];
            const BadgeIcon = badge?.icon;
            const photoName = `foto ${index + 1}`;
            return (
              <li
                key={image.id}
                className="relative aspect-square overflow-hidden rounded-xl border border-border-light bg-secondary"
              >
                {/^https?:\/\//.test(image.storageKey) ? (
                  <Image
                    src={mediaHref(image.storageKey)}
                    alt={image.altText || `${data.animal.name}, ${photoName}`}
                    fill
                    unoptimized
                    sizes="160px"
                    className={cn(
                      "object-cover",
                      image.moderationStatus === "rejected" && "opacity-50",
                    )}
                  />
                ) : (
                  <span className="flex size-full items-center justify-center text-neutral-400">
                    <ImageOff className="size-6" aria-hidden="true" />
                    <span className="sr-only">Prévia indisponível</span>
                  </span>
                )}
                {badge ? (
                  <Badge
                    size="sm"
                    tone={badge.tone}
                    className="absolute top-1 left-1 px-1.5"
                  >
                    {BadgeIcon ? (
                      <BadgeIcon className={iconSize.sm} aria-hidden="true" />
                    ) : null}
                    {badge.label}
                  </Badge>
                ) : null}
                {busyImageId === image.id ? (
                  <span className="absolute inset-0 flex items-center justify-center bg-white/60">
                    <Loader2
                      className="size-6 animate-spin text-neutral-900 motion-reduce:animate-none"
                      aria-hidden="true"
                    />
                    <span className="sr-only">Atualizando {photoName}</span>
                  </span>
                ) : null}
                <div className="absolute inset-x-1 bottom-1 flex justify-between gap-1">
                  <div className="flex gap-1">
                    {/* Only photos sent by the person who submitted the
                        animal wait for the organization; Go approves the
                        organization's own uploads at once. */}
                    {canModerate && image.moderationStatus === "pending" ? (
                      <button
                        type="button"
                        disabled={isChanging}
                        onClick={() => handleModerate(image.id, "approved")}
                        aria-label={`Aprovar ${photoName}`}
                        className={cn(
                          tileButtonClass,
                          "bg-primary text-neutral-900",
                          pressSoft.sm,
                        )}
                      >
                        <Check
                          className="size-4"
                          strokeWidth={2.75}
                          aria-hidden="true"
                        />
                      </button>
                    ) : null}
                    {canModerate && image.moderationStatus === "pending" ? (
                      <button
                        type="button"
                        disabled={isChanging}
                        onClick={() => handleModerate(image.id, "rejected")}
                        aria-label={`Recusar ${photoName}`}
                        className={cn(
                          tileButtonClass,
                          "bg-white text-neutral-900",
                          pressSoft.sm,
                        )}
                      >
                        <Ban className="size-4" aria-hidden="true" />
                      </button>
                    ) : null}
                  </div>
                  <button
                    type="button"
                    disabled={isChanging}
                    onClick={() =>
                      remove.mutate({ id: data.animal.id, imageId: image.id })
                    }
                    aria-label={`Remover ${photoName}`}
                    className={cn(
                      tileButtonClass,
                      "bg-neutral-900 text-white",
                      pressSoft.sm,
                    )}
                  >
                    <Trash2 className="size-4" aria-hidden="true" />
                  </button>
                </div>
              </li>
            );
          })}
          <li>
            <label
              htmlFor={UPLOAD_INPUT_ID}
              aria-disabled={isUploading || undefined}
              className={cn(
                "flex aspect-square cursor-pointer flex-col items-center justify-center gap-1 rounded-xl border border-dashed border-stone-300 bg-neutral-50 text-center text-xs font-semibold text-neutral-900 hover:bg-primary-faint has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-primary aria-disabled:cursor-wait aria-disabled:opacity-60",
                pressSoft.sm,
              )}
            >
              {isUploading ? (
                <Loader2
                  className="size-5 animate-spin motion-reduce:animate-none"
                  aria-hidden="true"
                />
              ) : (
                <Plus className="size-5" aria-hidden="true" />
              )}
              {isUploading ? "Enviando..." : "Adicionar"}
              <input
                id={UPLOAD_INPUT_ID}
                type="file"
                accept={IMAGE_TYPES.join(",")}
                disabled={isUploading}
                multiple
                aria-describedby={UPLOAD_HINT_ID}
                className="sr-only"
                onChange={handleFileChange}
              />
            </label>
          </li>
        </ul>
        {isDragging ? (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center gap-2 rounded-2xl bg-primary-faint/90 text-sm font-semibold text-neutral-900"
          >
            <Upload
              className="size-6 text-accent-tertiary"
              aria-hidden="true"
            />
            Solte as fotos para enviar
          </div>
        ) : null}
      </div>
      <p id={UPLOAD_HINT_ID} className="text-xs text-neutral-600">
        Arraste fotos para cá ou toque em Adicionar. JPEG, PNG ou WebP de até 10
        MB cada.{" "}
        {canModerate
          ? "As fotos aparecem na galeria assim que enviadas."
          : "Novas fotos aguardam a aprovação da ONG antes de aparecer na galeria pública."}
      </p>
      {upload.isSuccess && !canModerate ? (
        <p role="status" className="text-sm font-medium text-accent-tertiary">
          Foto enviada para a ONG aprovar.
        </p>
      ) : null}
      <FormError id="image-manager-error">
        {upload.error?.message ??
          moderate.error?.message ??
          remove.error?.message}
      </FormError>
    </section>
  );
}
