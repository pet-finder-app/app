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

/**
 * Unread notification and message totals for navigation badges. Polls every
 * minute; failures leave the badge hidden rather than inventing counts.
 */
export function useUnreadCounts(scope: UnreadScope = { kind: "personal" }) {
  const client = useQueryClient();
  const organizationId =
    scope.kind === "organization" ? scope.organizationId : undefined;
  const isReady = scope.kind === "personal" || Boolean(organizationId);
  const notificationFilter: NotificationFilter = organizationId
    ? { audience: "organization", organizationId }
    : { audience: "requester" };
  const notifications = useQuery({
    ...notificationUnreadOptions(notificationFilter),
    enabled: isReady,
  });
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
  });
  const messages =
    conversations.data && listed.data
      ? conversations.data.items.reduce(
          (total, item) =>
            listed.data.has(item.conversationId)
              ? total + item.unreadCount
              : total,
          0,
        )
      : 0;
  return {
    notifications: isReady ? (notifications.data?.count ?? 0) : 0,
    messages,
  };
}
