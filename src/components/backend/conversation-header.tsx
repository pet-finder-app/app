"use client";

import { PawIcon } from "@/components/brand/paw-icon";
import { profileIdentity } from "@/components/community/organization-identity";
import { queryKeys } from "@/lib/api/keys";
import { hasNextPage } from "@/lib/api/pagination";
import { conversationsOptions, organizationOptions } from "@/lib/api/queries";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { UserRound } from "lucide-react";
import Image from "next/image";

type ConversationHeaderProps = {
  conversationId: string;
  /** NGO context: the conversation is listed under this organization. */
  organizationId?: string;
};

type ConversationSummary = {
  name: string;
  animalName: string;
  /** Organization shown to the adopter; NGOs see the person instead. */
  organizationId: string | null;
};

/**
 * Who the viewer is talking to. Go has no single-conversation read, so the
 * summary comes from the same list the viewer's conversation screen uses.
 */
export function ConversationHeader({
  conversationId,
  organizationId,
}: ConversationHeaderProps) {
  const client = useQueryClient();
  const summary = useQuery({
    // Under the list prefix, so list invalidations refresh it too.
    queryKey: [
      ...queryKeys.conversationList(organizationId),
      "summary",
      conversationId,
    ],
    queryFn: async (): Promise<ConversationSummary | null> => {
      for (let page = 1; ; page++) {
        const result = await client.fetchQuery(
          conversationsOptions(organizationId, page),
        );
        const item = result.items.find((entry) => entry.id === conversationId);
        if (item)
          return "counterpartyName" in item
            ? {
                name: item.counterpartyName,
                animalName: item.animalName,
                organizationId: null,
              }
            : {
                name: item.organizationName,
                animalName: item.animalName,
                organizationId: item.organizationId,
              };
        if (!hasNextPage(result.page)) return null;
      }
    },
  });
  const organization = useQuery({
    ...organizationOptions(summary.data?.organizationId ?? ""),
    enabled: Boolean(summary.data?.organizationId),
  });
  const logoUrl = organization.data
    ? profileIdentity(organization.data).logoUrl
    : null;
  const isOrganization = Boolean(summary.data?.organizationId);

  return (
    <header className="sticky top-[calc(3rem+env(safe-area-inset-top))] z-10 -mx-4 -mt-6 flex items-center gap-3 border-b border-border-light bg-white px-4 py-2.5">
      <span className="relative flex size-10 shrink-0 items-center justify-center overflow-hidden rounded-full bg-secondary text-neutral-600">
        {logoUrl ? (
          <Image
            src={logoUrl}
            alt=""
            fill
            sizes="40px"
            className="object-cover"
          />
        ) : isOrganization ? (
          <PawIcon className="size-5" />
        ) : (
          <UserRound className="size-5" aria-hidden="true" />
        )}
      </span>
      <div className="min-w-0 flex-1">
        <h1 className="truncate text-base font-bold">
          {summary.data?.name ??
            (summary.isPending ? "Carregando..." : "Conversa")}
        </h1>
        {summary.data ? (
          <p className="truncate text-xs text-neutral-600">
            Sobre {summary.data.animalName}
          </p>
        ) : null}
      </div>
    </header>
  );
}
