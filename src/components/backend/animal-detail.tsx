"use client";
import { AnimalAttributesList } from "@/components/animals/animal-attributes-list";
import { LIFECYCLE_STATUS_LABELS } from "@/components/animals/animal-labels";
import { FollowButton } from "@/components/community/follow-button";
import { profileIdentity } from "@/components/community/organization-identity";
import { ReportButton } from "@/components/community/report-button";
import { NgoPostHeader } from "@/components/ngo/ngo-post-header";
import { PostMediaCarousel } from "@/components/posts/post-media-carousel";
import {
  Badge,
  Button,
  cn,
  EmptyState,
  FormError,
  iconSize,
  LinkButton,
  LoadingState,
  Textarea,
  type BadgeTone,
} from "@/components/ui";
import { ApiError } from "@/lib/api/client";
import { queryKeys } from "@/lib/api/keys";
import { apiMutations } from "@/lib/api/mutations";
import {
  animalOptions,
  likedAnimalIdsOptions,
  organizationOptions,
} from "@/lib/api/queries";
import { authUrl } from "@/lib/auth-redirect";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ChevronRight,
  Clock,
  HandCoins,
  Heart,
  HeartPulse,
  ImageOff,
  MapPin,
  Pencil,
  Smile,
  type LucideIcon,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent, type ReactNode } from "react";
import { ApplicationStatusBadge } from "./application-status-badge";
import { mediaHref } from "./labels";
import { QueryStatus } from "./query-status";

const STATUS_TONES: Record<string, BadgeTone> = {
  available: "success",
  adoption_in_progress: "info",
  adopted: "info",
  pending_organization: "warning",
  under_review: "warning",
  unavailable: "outline",
  archived: "outline",
};

/** Why Go no longer shows the animal (HTTP 410 problem codes). */
const UNLISTED_MESSAGES: Record<string, { title: string; body: string }> = {
  animal_archived: {
    title: "Este animal foi arquivado",
    body: "A ONG retirou o anúncio, então ele não está mais disponível para adoção.",
  },
  animal_in_adoption: {
    title: "Este animal está em processo de adoção",
    body: "A ONG já aprovou um pedido para ele. Se a adoção não for concluída, ele pode voltar a ficar disponível.",
  },
  animal_adopted: {
    title: "Este animal já foi adotado",
    body: "Ele encontrou uma família. Veja outros animais no início.",
  },
  animal_unavailable: {
    title: "Este animal não está disponível",
    body: "No momento ele não pode receber pedidos de adoção.",
  },
};

/** Same explanations for signed-in viewers, who still receive the animal. */
const STATUS_UNLISTED_CODES: Record<string, string> = {
  archived: "animal_archived",
  adoption_in_progress: "animal_in_adoption",
  adopted: "animal_adopted",
  unavailable: "animal_unavailable",
};

/** Fragment the login round trip returns to, at the adoption request. */
const ADOPTION_ANCHOR = "quero-adotar";

type AnimalDetailProps = {
  id: string;
  /** Null for visitors: the page is public, personal actions lead to login. */
  userId: string | null;
  organizationId?: string;
};

export function AnimalDetail({
  id,
  userId,
  organizationId,
}: AnimalDetailProps) {
  const query = useQuery(animalOptions(id));
  const client = useQueryClient();
  const like = useMutation({
    ...apiMutations.like(),
    // Show the new state at once instead of waiting for the list refetch.
    onSuccess: (result) =>
      client.setQueryData<string[]>(queryKeys.likedAnimalIds, (ids = []) =>
        result.liked
          ? [...new Set([...ids, id])]
          : ids.filter((likedId) => likedId !== id),
      ),
  });
  const isVisitor = userId === null;
  const likedIds = useQuery({ ...likedAnimalIdsOptions, enabled: !isVisitor });
  const isLiked = likedIds.data?.includes(id) ?? false;
  const application = useMutation(apiMutations.createApplication());
  const [introduction, setIntroduction] = useState("");
  const router = useRouter();
  const responsibleOrganizationId =
    query.data?.animal.responsibleOrganizationId ?? null;
  const organization = useQuery({
    ...organizationOptions(responsibleOrganizationId ?? ""),
    enabled: Boolean(responsibleOrganizationId),
  });
  function handleRequestAdoption(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (application.isPending) return;
    application.mutate(
      { animalId: id, introduction },
      {
        onSuccess: (result) =>
          router.push(`/adopter/adoptions/${result.application.id}`),
      },
    );
  }
  const data = query.data;
  if (!data) {
    const unlisted =
      query.error instanceof ApiError && query.error.code
        ? UNLISTED_MESSAGES[query.error.code]
        : undefined;
    if (unlisted)
      return (
        <EmptyState icon={ImageOff}>
          <span className="flex flex-col gap-2">
            <span className="font-bold">{unlisted.title}</span>
            <span>{unlisted.body}</span>
          </span>
        </EmptyState>
      );
    return (
      <>
        {query.isPending ? <LoadingState /> : null}
        <QueryStatus query={query} hasPendingText={false} />
      </>
    );
  }

  const { animal } = data;
  const photos = data.images
    .filter(
      (image) =>
        image.moderationStatus === "approved" &&
        /^https?:\/\//.test(image.storageKey),
    )
    .map((image) => ({
      url: mediaHref(image.storageKey),
      type: "image" as const,
    }));
  // Go only returns pending images to people allowed to moderate or edit them.
  const hasPendingPhotos = data.images.some(
    (image) => image.moderationStatus === "pending" && !image.removedAt,
  );
  const place = [animal.city, animal.stateCode].filter(Boolean).join(" · ");
  const isOwnOrganization = Boolean(
    organizationId && animal.responsibleOrganizationId === organizationId,
  );
  const canEdit = animal.submittedBy === userId || isOwnOrganization;
  // Go allows a new request only after the viewer withdrew the previous one.
  const viewerApplication = data.viewerApplication;
  const hasOpenRequest =
    viewerApplication !== null && viewerApplication.status !== "withdrawn";
  // Archived animals only stay visible to people already linked to them, so
  // favoriting, following or reporting from here no longer makes sense.
  const isArchived = animal.status === "archived";
  const statusCode = STATUS_UNLISTED_CODES[animal.status];
  const unlistedNotice =
    statusCode && !canEdit && !hasOpenRequest
      ? UNLISTED_MESSAGES[statusCode]
      : undefined;
  const canRequestAdoption =
    !isVisitor &&
    animal.status === "available" &&
    animal.submittedBy !== userId &&
    !hasOpenRequest;

  return (
    <>
      <div className="-mx-4">
        {photos.length ? (
          <PostMediaCarousel
            post={{ media: photos }}
            petName={animal.name}
            tone="bg-secondary"
            edgeToEdge
            showTag={false}
            enablePhotoViewer
          />
        ) : (
          <div className="flex aspect-square flex-col items-center justify-center gap-3 bg-secondary px-8 text-center text-sm text-neutral-600">
            {hasPendingPhotos ? (
              <Clock
                className="size-10 text-neutral-400"
                strokeWidth={1.75}
                aria-hidden="true"
              />
            ) : (
              <ImageOff
                className="size-10 text-neutral-400"
                strokeWidth={1.75}
                aria-hidden="true"
              />
            )}
            <p>
              {hasPendingPhotos
                ? "As fotos deste animal aguardam aprovação da ONG."
                : "Este animal ainda não tem fotos."}
            </p>
          </div>
        )}
      </div>

      <header className="flex flex-col gap-2">
        <div className="flex items-start justify-between gap-3">
          <h1 className="text-2xl font-bold break-words">{animal.name}</h1>
          {canEdit ? (
            <LinkButton
              href={`/ngo/pets/${id}/edit`}
              variant="outline"
              size="sm"
              className="shrink-0"
            >
              <Pencil className={iconSize.md} aria-hidden="true" />
              Editar
            </LinkButton>
          ) : null}
        </div>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
          <Badge size="sm" tone={STATUS_TONES[animal.status] ?? "outline"}>
            {LIFECYCLE_STATUS_LABELS[animal.status] ?? "Situação não informada"}
          </Badge>
          {place ? (
            <span className="inline-flex items-center gap-1 text-sm text-neutral-600">
              <MapPin className={iconSize.md} aria-hidden="true" />
              {place}
            </span>
          ) : null}
        </div>
      </header>

      {unlistedNotice ? (
        <div
          role="status"
          className="flex items-start gap-3 rounded-2xl bg-secondary p-4 text-sm"
        >
          <ImageOff
            className="size-5 shrink-0 text-neutral-600"
            aria-hidden="true"
          />
          <span className="flex flex-col gap-1">
            <span className="font-bold">{unlistedNotice.title}</span>
            <span className="text-neutral-600">{unlistedNotice.body}</span>
          </span>
        </div>
      ) : null}

      {animal.description ? (
        <p className="leading-relaxed whitespace-pre-line">
          {animal.description}
        </p>
      ) : null}

      <section
        aria-labelledby="animal-details-title"
        className="flex flex-col gap-3"
      >
        <h2 id="animal-details-title" className="text-lg font-bold">
          Características
        </h2>
        <AnimalAttributesList animal={animal} />
      </section>

      {animal.healthNotes ? (
        <NoteSection icon={HeartPulse} title="Saúde">
          {animal.healthNotes}
        </NoteSection>
      ) : null}
      {animal.behaviorNotes ? (
        <NoteSection icon={Smile} title="Comportamento">
          {animal.behaviorNotes}
        </NoteSection>
      ) : null}

      {organization.data ? (
        <section
          aria-labelledby="animal-organization-title"
          className="flex flex-col gap-3"
        >
          <h2 id="animal-organization-title" className="text-lg font-bold">
            ONG responsável
          </h2>
          <Link
            href={`/organizations/${encodeURIComponent(organization.data.id)}`}
            className="-mx-4 rounded-2xl hover:bg-secondary focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-accent-tertiary"
          >
            <NgoPostHeader
              {...profileIdentity(organization.data)}
              action={
                <ChevronRight
                  className="size-5 shrink-0 text-neutral-600"
                  aria-hidden="true"
                />
              }
            />
          </Link>
          {isOwnOrganization ? null : (
            <div className="flex flex-wrap items-center justify-between gap-3">
              {isVisitor || isArchived ? (
                <span />
              ) : (
                <FollowButton organizationId={organization.data.id} />
              )}
              <LinkButton
                href={`/adopter/donate/${encodeURIComponent(organization.data.id)}`}
                variant="outline"
                size="sm"
              >
                <HandCoins className={iconSize.sm} aria-hidden="true" />
                Doar
              </LinkButton>
            </div>
          )}
        </section>
      ) : null}

      {isVisitor || isArchived ? null : (
        <div className="flex flex-col gap-2 border-t border-border-light pt-4">
          <Button
            variant="outline"
            icon={Heart}
            aria-pressed={isLiked}
            loading={like.isPending || likedIds.isPending}
            onClick={() => like.mutate({ type: "pet", id, liked: isLiked })}
            className={cn(
              isLiked &&
                "[&_svg]:fill-accent-tertiary [&_svg]:text-accent-tertiary",
            )}
          >
            {isLiked ? "Nos favoritos" : "Adicionar aos favoritos"}
          </Button>
          <FormError id="animal-like-error" collapsible>
            {like.error?.message ?? likedIds.error?.message}
          </FormError>
        </div>
      )}

      {canEdit || isVisitor || isArchived ? null : (
        <ReportButton targetType="pet" targetId={id} />
      )}

      {isVisitor && animal.status === "available" ? (
        <section
          id={ADOPTION_ANCHOR}
          aria-labelledby="adoption-request-title"
          className="flex scroll-mt-16 flex-col gap-3 border-t border-border-light pt-4"
        >
          <h2 id="adoption-request-title" className="text-lg font-bold">
            Quero adotar
          </h2>
          <p className="text-sm text-neutral-600">
            Entre ou crie sua conta para enviar o pedido. Depois você volta
            direto para {animal.name}.
          </p>
          <LinkButton
            href={authUrl(
              "/login",
              `/pets/${encodeURIComponent(id)}#${ADOPTION_ANCHOR}`,
            )}
            size="lg"
          >
            Entrar para adotar
          </LinkButton>
          <LinkButton
            href={authUrl(
              "/register",
              `/pets/${encodeURIComponent(id)}#${ADOPTION_ANCHOR}`,
            )}
            variant="outline"
            size="lg"
          >
            Criar conta
          </LinkButton>
        </section>
      ) : null}

      {viewerApplication && hasOpenRequest ? (
        <section
          aria-labelledby="adoption-request-title"
          className="flex flex-col gap-3"
        >
          <h2 id="adoption-request-title" className="text-lg font-bold">
            Seu pedido de adoção
          </h2>
          <div>
            <ApplicationStatusBadge status={viewerApplication.status} />
          </div>
          <p className="text-sm text-neutral-600">
            Você já enviou um pedido para {animal.name}. Só é possível enviar
            outro se desistir deste.
          </p>
          <Link
            href={`/adopter/adoptions/${viewerApplication.id}`}
            className="self-start font-bold text-accent-tertiary underline underline-offset-2"
          >
            Ver meu pedido
          </Link>
        </section>
      ) : null}
      {canRequestAdoption ? (
        <form
          id={ADOPTION_ANCHOR}
          onSubmit={handleRequestAdoption}
          aria-labelledby="adoption-request-title"
          className="flex scroll-mt-16 flex-col gap-3"
        >
          <h2 id="adoption-request-title" className="text-lg font-bold">
            Quero adotar
          </h2>
          <p className="text-sm text-neutral-600">
            Conte um pouco sobre você para a ONG. Depois do pedido, você e a ONG
            conversam pelo chat do Petfinder.
          </p>
          {viewerApplication?.status === "withdrawn" ? (
            <p className="text-sm text-neutral-600">
              Você desistiu do pedido anterior e pode enviar um novo.
            </p>
          ) : null}
          <Textarea
            id="adoption-introduction"
            label="Apresente-se à ONG"
            required
            minLength={20}
            maxLength={3000}
            value={introduction}
            onChange={(event) => setIntroduction(event.target.value)}
          />
          <FormError id="application-create-error">
            {application.error?.message}
          </FormError>
          <Button type="submit" size="lg" loading={application.isPending}>
            Quero adotar
          </Button>
        </form>
      ) : null}
    </>
  );
}

type NoteSectionProps = {
  icon: LucideIcon;
  title: string;
  children: ReactNode;
};

function NoteSection({ icon: Icon, title, children }: NoteSectionProps) {
  return (
    <section className="flex flex-col gap-1.5">
      <h2 className="flex items-center gap-2 text-lg font-bold">
        <Icon className="size-5 text-accent-tertiary" aria-hidden="true" />
        {title}
      </h2>
      <p className="leading-relaxed whitespace-pre-line">{children}</p>
    </section>
  );
}
