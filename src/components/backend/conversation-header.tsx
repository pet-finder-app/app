"use client";

import { PawIcon } from "@/components/brand/paw-icon";
import { profileIdentity } from "@/components/community/organization-identity";
import { queryKeys } from "@/lib/api/keys";
import { hasNextPage } from "@/lib/api/pagination";
import {
  applicationOptions,
  conversationsOptions,
  organizationOptions,
} from "@/lib/api/queries";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ChevronRight } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useState, type ReactNode } from "react";
import {
  AdopterProfileSheet,
  decodeScreeningAnswers,
} from "./adopter-profile-sheet";
import { PersonAvatar } from "./person-avatar";

type ConversationHeaderProps = {
  conversationId: string;
  /** NGO context: the conversation is listed under this organization. */
  organizationId?: string;
};

type ConversationSummary = {
  name: string;
  animalName: string;
  /** NGO view: the person's avatar and the request the chat belongs to. */
  avatarUrl: string | null;
  applicationId: string | null;
  /** Adopter view: the organization on the other side. */
  organizationId: string | null;
  /** Go's conversation status: only `open` accepts messages. */
  status: string;
};

const HEADER_CLASS =
  "sticky top-[calc(3rem+env(safe-area-inset-top))] z-10 -mx-4 -mt-6 border-b border-border-light bg-white";
const ROW_CLASS = "flex w-full items-center gap-3 px-4 py-2.5 text-left";
const INTERACTIVE_CLASS =
  "hover:bg-primary-faint focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent-tertiary";

/**
 * The conversation as listed for the viewer. Go has no single-conversation
 * read, so it comes from the same list the viewer's conversation screen uses.
 */
export function useConversationSummary(
  conversationId: string,
  organizationId?: string,
) {
  const client = useQueryClient();
  return useQuery({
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
                avatarUrl: item.counterpartyAvatarUrl || null,
                applicationId: item.applicationId,
                organizationId: null,
                status: item.status,
              }
            : {
                name: item.organizationName,
                animalName: item.animalName,
                avatarUrl: null,
                applicationId: null,
                organizationId: item.organizationId,
                status: item.status,
              };
        if (!hasNextPage(result.page)) return null;
      }
    },
  });
}

/**
 * Who the viewer is talking to. The name opens the adopter's profile (NGO view) or the NGO page (adopter view).
 */
export function ConversationHeader({
  conversationId,
  organizationId,
}: ConversationHeaderProps) {
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const summary = useConversationSummary(conversationId, organizationId);
  const data = summary.data;
  const organization = useQuery({
    ...organizationOptions(data?.organizationId ?? ""),
    enabled: Boolean(data?.organizationId),
  });
  const application = useQuery({
    ...applicationOptions(data?.applicationId ?? ""),
    enabled: isProfileOpen && Boolean(data?.applicationId),
  });
  const logoUrl = organization.data
    ? profileIdentity(organization.data).logoUrl
    : null;

  const content: ReactNode = (
    <>
      {data?.organizationId ? (
        <span className="relative flex size-10 shrink-0 items-center justify-center overflow-hidden rounded-full bg-secondary">
          {logoUrl ? (
            <Image
              src={logoUrl}
              alt=""
              fill
              sizes="40px"
              className="object-cover"
            />
          ) : (
            <PawIcon className="size-5" />
          )}
        </span>
      ) : (
        <PersonAvatar url={data?.avatarUrl} className="size-10" />
      )}
      <span className="min-w-0 flex-1">
        <span className="block truncate text-base font-bold">
          {data?.name ?? (summary.isPending ? "Carregando..." : "Conversa")}
        </span>
        {data ? (
          <span className="block truncate text-xs text-neutral-600">
            Sobre {data.animalName}
          </span>
        ) : null}
      </span>
    </>
  );
  const chevron = (
    <ChevronRight
      className="size-5 shrink-0 text-neutral-600"
      aria-hidden="true"
    />
  );

  return (
    <header className={HEADER_CLASS}>
      <h1 className="sr-only">
        {data ? `Conversa com ${data.name}` : "Conversa"}
      </h1>
      {data?.organizationId ? (
        <Link
          href={`/organizations/${encodeURIComponent(data.organizationId)}`}
          aria-label={`Ver perfil de ${data.name}`}
          className={`${ROW_CLASS} ${INTERACTIVE_CLASS}`}
        >
          {content}
          {chevron}
        </Link>
      ) : data?.applicationId ? (
        <button
          type="button"
          aria-haspopup="dialog"
          aria-label={`Ver perfil de ${data.name}`}
          onClick={() => setIsProfileOpen(true)}
          className={`${ROW_CLASS} ${INTERACTIVE_CLASS}`}
        >
          {content}
          {chevron}
        </button>
      ) : (
        <div className={ROW_CLASS}>{content}</div>
      )}
      {isProfileOpen && data ? (
        application.data ? (
          <AdopterProfileSheet
            name={application.data.application.adopterName}
            email={application.data.application.adopterEmail}
            verificationStatus={
              application.data.application.adopterVerificationStatus
            }
            avatarUrl={application.data.application.adopterAvatarUrl}
            introduction={application.data.application.applicantMessage}
            answers={
              application.data.screening
                ? decodeScreeningAnswers(application.data.screening.answers)
                : null
            }
            onClose={() => setIsProfileOpen(false)}
          />
        ) : null
      ) : null}
    </header>
  );
}
