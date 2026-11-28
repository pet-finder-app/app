"use client";

import { formatDate } from "@/components/backend/labels";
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
                <NotificationIcon organization={item.organization} />
                <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                  <span className={cn(isUnread && "font-bold")}>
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
                      {formatDate(item.createdAt)}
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
  organization: NotificationResponse["organization"];
};

/** The organization's logo when Go serves one, otherwise a neutral icon. */
function NotificationIcon({ organization }: NotificationIconProps) {
  const logoUrl = organization
    ? organizationIdentity({
        name: organization.displayName,
        slug: organization.slug,
        logoUrl: organization.logoUrl || null,
      }).logoUrl
    : null;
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
