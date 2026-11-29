"use client";

import {
  conversationUnreadOptions,
  notificationUnreadOptions,
  type NotificationFilter,
} from "@/lib/api/community";
import { queryKeys } from "@/lib/api/keys";
import { hasNextPage } from "@/lib/api/pagination";
import { conversationsOptions } from "@/lib/api/queries";
import { useQuery, useQueryClient } from "@tanstack/react-query";

/**
 * Whose conversations and notifications a badge counts: the person's own, or
 * one organization's. Go's unread conversation total mixes both (it includes
 * every organization the person is an active member of), so each navigation
 * keeps only its own conversations; notifications are filtered by Go.
 */
export type UnreadScope =
  | { kind: "personal" }
  | { kind: "organization"; organizationId: string | null };

const scopeOrganizationId = (scope: UnreadScope) =>
  scope.kind === "organization" ? scope.organizationId : undefined;

/** Ready once an organization scope knows which organization it counts. */
const isScopeReady = (scope: UnreadScope) =>
  scope.kind === "personal" || Boolean(scope.organizationId);

/**
 * Unread notifications for the header bell. Polls every minute; failures
 * leave the badge hidden rather than inventing counts.
 */
export function useUnreadNotifications(
  scope: UnreadScope = { kind: "personal" },
) {
  const organizationId = scopeOrganizationId(scope);
  const isReady = isScopeReady(scope);
  const filter: NotificationFilter = organizationId
    ? { audience: "organization", organizationId }
    : { audience: "requester" };
  const notifications = useQuery({
    ...notificationUnreadOptions(filter),
    enabled: isReady,
  });
  return isReady ? (notifications.data?.count ?? 0) : 0;
}

/**
 * Unread messages for the tab bar badge, counting only the conversations this
 * navigation lists. Polls every minute; failures leave the badge hidden.
 */
export function useUnreadMessages(scope: UnreadScope = { kind: "personal" }) {
  const client = useQueryClient();
  const organizationId = scopeOrganizationId(scope);
  const isReady = isScopeReady(scope);
  const conversations = useQuery(conversationUnreadOptions());
  // IDs of the conversations this navigation lists, across all of Go's pages.
  const listed = useQuery({
    queryKey: [
      ...queryKeys.conversationList(organizationId ?? undefined),
      "ids",
    ],
    enabled: isReady,
    queryFn: async () => {
      const ids = new Set<string>();
      for (let page = 1; ; page++) {
        const result = await client.fetchQuery(
          conversationsOptions(organizationId ?? undefined, page),
        );
        for (const item of result.items) ids.add(item.id);
        if (!hasNextPage(result.page)) return ids;
      }
    },
    refetchInterval: 60_000,
    refetchOnWindowFocus: false,
  });
  return conversations.data && listed.data
    ? conversations.data.items.reduce(
        (total, item) =>
          listed.data.has(item.conversationId)
            ? total + item.unreadCount
            : total,
        0,
      )
    : 0;
}
