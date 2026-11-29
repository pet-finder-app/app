"use client";

import { servedImageHref } from "@/components/backend/labels";
import { PersonAvatar } from "@/components/backend/person-avatar";
import { QueryStatus } from "@/components/backend/query-status";
import { PawIcon } from "@/components/brand/paw-icon";
import { Button, EmptyState, FormError, cn } from "@/components/ui";
import {
  communityMutations,
  notificationsOptions,
  type NotificationFilter,
} from "@/lib/api/community";
import type { NotificationResponse } from "@/lib/backend/contracts";
import { useInfiniteQuery, useMutation } from "@tanstack/react-query";
import { Bell } from "lucide-react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { notificationHref } from "./notification-labels";
import { organizationIdentity } from "./organization-identity";

const DATE_FORMAT = new Intl.DateTimeFormat("pt-BR", { dateStyle: "short" });
const TIME_FORMAT = new Intl.DateTimeFormat("pt-BR", { timeStyle: "short" });

/** Date and time without seconds, such as "28/11/2026 · 14:30". */
function formatCreatedAt(value: string): string {
  const date = new Date(value);
  return `${DATE_FORMAT.format(date)} · ${TIME_FORMAT.format(date)}`;
}

type NotificationListProps = {
  /** Personal notifications, or those received for one organization. */
  filter: NotificationFilter;
};

/**
 * Go notifications with read actions. Go writes each title and body; items
 * link to the adopter or NGO page for their side of the case (`audience`).
 */
export function NotificationList({ filter }: NotificationListProps) {
  const router = useRouter();
  const query = useInfiniteQuery(notificationsOptions(filter));
  const read = useMutation(communityMutations.readNotifications(filter));
  const items = query.data?.pages.flatMap((page) => page.items) ?? [];
  const hasUnread = items.some((item) => item.readAt === null);

  function handleOpen(item: NotificationResponse) {
    const href = notificationHref(item);
    if (item.readAt === null)
      read.mutate(item.id, {
        onSuccess: () => {
          if (href) router.push(href);
        },
      });
    else if (href) router.push(href);
  }

  return (
    <section aria-label="Notificações" className="flex flex-col gap-3">
      <QueryStatus query={query} />
      {hasUnread ? (
        <Button
          variant="outline"
          loading={read.isPending && read.variables === undefined}
          disabled={read.isPending}
          onClick={() => read.mutate(undefined)}
        >
          Marcar todas como lidas
        </Button>
      ) : null}
      <FormError id="notification-error" collapsible>
        {read.error?.message}
      </FormError>
      {query.data && items.length === 0 ? (
        <EmptyState icon={Bell}>Você não tem notificações.</EmptyState>
      ) : null}
      <ul className="flex flex-col gap-2">
        {items.map((item) => {
          const isUnread = item.readAt === null;
          const href = notificationHref(item);
          return (
            <li key={item.id}>
              <button
                type="button"
                disabled={read.isPending || (!href && !isUnread)}
                onClick={() => handleOpen(item)}
                className={cn(
                  "flex w-full items-start gap-3 rounded-2xl border border-border-light px-3 py-3 text-left focus-visible:outline-2 focus-visible:outline-accent-tertiary disabled:cursor-default",
                  isUnread ? "bg-secondary" : "bg-white",
                )}
              >
                <NotificationIcon notification={item} />
                <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                  <span className="font-bold">
                    {item.title}
                    {isUnread ? (
                      <span className="sr-only"> (não lida)</span>
                    ) : null}
                  </span>
                  {item.body ? (
                    <span className="text-sm break-words text-neutral-700">
                      {item.body}
                    </span>
                  ) : null}
                  <span className="text-xs text-neutral-600">
                    {item.organization ? (
                      <>{item.organization.displayName} · </>
                    ) : null}
                    <time dateTime={item.createdAt}>
                      {formatCreatedAt(item.createdAt)}
                    </time>
                  </span>
                  {!href && isUnread ? (
                    <span className="text-xs text-neutral-600">
                      Toque para marcar como lida.
                    </span>
                  ) : null}
                </span>
                <span
                  aria-hidden="true"
                  className={cn(
                    "mt-1.5 size-2 shrink-0 rounded-full",
                    isUnread ? "bg-accent-tertiary" : "bg-transparent",
                  )}
                />
              </button>
            </li>
          );
        })}
      </ul>
      {query.hasNextPage ? (
        <Button
          variant="outline"
          loading={query.isFetchingNextPage}
          onClick={() => void query.fetchNextPage()}
        >
          Carregar mais notificações
        </Button>
      ) : null}
    </section>
  );
}

type NotificationIconProps = {
  notification: Pick<
    NotificationResponse,
    "animal" | "organization" | "person" | "audience"
  >;
};

/** A served organization logo, or null. */
function logoHref(organization: NotificationResponse["organization"]) {
  return organization
    ? organizationIdentity({
        name: organization.displayName,
        slug: organization.slug,
        logoUrl: organization.logoUrl || null,
      }).logoUrl
    : null;
}

/**
 * The animal's photo when the notification is about one, badged with the
 * person who started the case (for members) or the organization's logo (for
 * the requester). Otherwise members see that person and requesters the
 * organization's logo, falling back to a neutral icon.
 */
function NotificationIcon({ notification }: NotificationIconProps) {
  const { animal, organization, person, audience } = notification;
  const logoUrl = logoHref(organization);
  if (animal) {
    const photo = servedImageHref(animal.photoUrl);
    return (
      <span className="relative shrink-0">
        <span className="relative flex size-10 items-center justify-center overflow-hidden rounded-xl bg-secondary text-neutral-400">
          {photo ? (
            <Image
              unoptimized
              src={photo}
              alt=""
              fill
              sizes="40px"
              className="object-cover"
            />
          ) : (
            <PawIcon className="size-5" />
          )}
        </span>
        {audience === "organization" && person ? (
          <span className="absolute -right-1.5 -bottom-1.5 rounded-full ring-2 ring-white">
            <PersonAvatar url={person.avatarUrl} className="size-5" />
          </span>
        ) : logoUrl ? (
          <span className="absolute -right-1.5 -bottom-1.5 size-5 overflow-hidden rounded-full bg-white ring-2 ring-white">
            <Image
              src={logoUrl}
              alt=""
              fill
              sizes="20px"
              className="object-cover"
            />
          </span>
        ) : null}
      </span>
    );
  }
  if (audience === "organization" && person)
    return <PersonAvatar url={person.avatarUrl} className="size-10" />;
  return (
    <span className="relative flex size-10 shrink-0 items-center justify-center overflow-hidden rounded-full bg-white text-accent-tertiary ring-1 ring-border-light">
      {logoUrl ? (
        <Image
          src={logoUrl}
          alt=""
          fill
          sizes="40px"
          className="object-cover"
        />
      ) : organization ? (
        <PawIcon className="size-5" />
      ) : (
        <Bell className="size-5" aria-hidden="true" />
      )}
    </span>
  );
}
