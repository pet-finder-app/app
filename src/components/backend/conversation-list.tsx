"use client";
import { PawIcon } from "@/components/brand/paw-icon";
import { profileIdentity } from "@/components/community/organization-identity";
import { Button, EmptyState, LoadingState } from "@/components/ui";
import { conversationUnreadOptions } from "@/lib/api/community";
import { hasNextPage } from "@/lib/api/pagination";
import {
  animalOptions,
  conversationsOptions,
  organizationOptions,
} from "@/lib/api/queries";
import { useQuery } from "@tanstack/react-query";
import { MessagesSquare, PawPrint } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { mediaHref } from "./labels";
import { PersonAvatar } from "./person-avatar";
import { QueryStatus } from "./query-status";

const timeFormat = new Intl.DateTimeFormat("pt-BR", {
  hour: "2-digit",
  minute: "2-digit",
});
const dateFormat = new Intl.DateTimeFormat("pt-BR", {
  day: "2-digit",
  month: "2-digit",
});

/** Today's messages show the time; older ones the day and month. */
function formatLastMessage(value: string | null) {
  if (!value) return null;
  const date = new Date(value);
  return date.toDateString() === new Date().toDateString()
    ? timeFormat.format(date)
    : dateFormat.format(date);
}

type ConversationRow = {
  id: string;
  animalId: string | null;
  animalName: string;
  /** Person (NGO view) or organization (adopter view) on the other side. */
  name: string;
  organizationId: string | null;
  /** NGO view: the person's avatar from Go. */
  avatarUrl: string | null;
  lastMessageBody: string;
  lastMessageAt: string | null;
};

type PetGroup = {
  key: string;
  animalId: string | null;
  animalName: string;
  conversations: ConversationRow[];
};

/** Groups keep Go's order, newest activity first, by their latest conversation. */
function groupByPet(rows: ConversationRow[]): PetGroup[] {
  const groups = new Map<string, PetGroup>();
  for (const row of rows) {
    const key = row.animalId ?? `name:${row.animalName}`;
    const group = groups.get(key) ?? {
      key,
      animalId: row.animalId,
      animalName: row.animalName,
      conversations: [],
    };
    group.conversations.push(row);
    groups.set(key, group);
  }
  return Array.from(groups.values());
}

type ConversationListProps = { organizationId?: string };

export function ConversationList({ organizationId }: ConversationListProps) {
  const [page, setPage] = useState(1);
  const query = useQuery(conversationsOptions(organizationId, page));
  // Refresh unread counts together with the conversation list.
  const unread = useQuery({
    ...conversationUnreadOptions(),
    refetchInterval: 15_000,
  });
  const unreadById = new Map<string, number>(
    unread.data?.items.map(
      (item) => [item.conversationId, item.unreadCount] as const,
    ),
  );
  const rows: ConversationRow[] =
    query.data?.items.map((item) => ({
      id: item.id,
      animalId: item.animalId,
      animalName: item.animalName,
      name:
        "counterpartyName" in item
          ? item.counterpartyName
          : item.organizationName,
      organizationId: "counterpartyName" in item ? null : item.organizationId,
      avatarUrl:
        "counterpartyName" in item ? item.counterpartyAvatarUrl || null : null,
      lastMessageBody: item.lastMessageBody,
      lastMessageAt: item.lastMessageAt,
    })) ?? [];
  const groups = groupByPet(rows);
  const basePath = organizationId
    ? "/ngo/conversations"
    : "/adopter/conversations";
  // Go's total decides whether more pages exist; never infer it from a full page.
  const hasNext = query.data ? hasNextPage(query.data.page) : false;
  return (
    <>
      <div className="flex flex-col gap-4 px-4 empty:hidden">
        <QueryStatus query={query} hasPendingText={false} />
      </div>
      {query.isPending ? <LoadingState /> : null}
      {query.data && !query.data.items.length ? (
        <EmptyState icon={MessagesSquare}>
          Você ainda não tem conversas.
        </EmptyState>
      ) : null}
      <div className="flex flex-col">
        {groups.map((group) => (
          <section
            key={group.key}
            aria-labelledby={`conversation-pet-${group.key}`}
            className="border-b border-border-light pb-1"
          >
            <PetHeader
              headingId={`conversation-pet-${group.key}`}
              animalId={group.animalId}
              animalName={group.animalName}
              count={group.conversations.length}
            />
            <ul className="flex flex-col">
              {group.conversations.map((conversation) => (
                <li key={conversation.id}>
                  <ConversationLink
                    href={`${basePath}/${conversation.id}`}
                    conversation={conversation}
                    unreadCount={unreadById.get(conversation.id) ?? 0}
                  />
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
      {/* Shown while a later page exists, or to return from the last one. */}
      {hasNext || page > 1 ? (
        <div className="flex gap-3 px-4 pt-4">
          <Button
            variant="outline"
            disabled={page === 1 || query.isFetching}
            onClick={() => setPage(page - 1)}
          >
            Voltar
          </Button>
          <Button
            variant="outline"
            disabled={!hasNext || query.isFetching}
            onClick={() => setPage(page + 1)}
          >
            Próxima
          </Button>
        </div>
      ) : null}
    </>
  );
}

type PetHeaderProps = {
  headingId: string;
  animalId: string | null;
  animalName: string;
  count: number;
};

function PetHeader({ headingId, animalId, animalName, count }: PetHeaderProps) {
  // Shares the pet page's cache; Go may refuse details the viewer cannot see.
  const detail = useQuery({
    ...animalOptions(animalId ?? ""),
    enabled: Boolean(animalId),
    retry: false,
  });
  const image = detail.data?.images.find(
    (item) =>
      item.moderationStatus === "approved" &&
      /^https?:\/\//.test(item.storageKey),
  );
  return (
    <div className="flex items-center gap-3 px-4 pt-4 pb-2">
      <span className="relative flex size-12 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-secondary text-neutral-400">
        {image ? (
          <Image
            unoptimized
            src={mediaHref(image.storageKey)}
            alt=""
            fill
            sizes="48px"
            className="object-cover"
          />
        ) : (
          <PawPrint className="size-5" aria-hidden="true" />
        )}
      </span>
      <div className="min-w-0 flex-1">
        <h2 id={headingId} className="truncate text-base font-bold">
          {animalName}
        </h2>
        <p className="text-xs text-neutral-600">
          {count === 1 ? "1 conversa" : `${count} conversas`}
        </p>
      </div>
    </div>
  );
}

type ConversationLinkProps = {
  href: string;
  conversation: ConversationRow;
  unreadCount: number;
};

function ConversationLink({
  href,
  conversation,
  unreadCount,
}: ConversationLinkProps) {
  const lastAt = formatLastMessage(conversation.lastMessageAt);
  return (
    <Link
      href={href}
      className="flex items-center gap-3 py-2.5 pr-4 pl-8 hover:bg-primary-faint focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent-tertiary"
    >
      <CounterpartyAvatar
        organizationId={conversation.organizationId}
        avatarUrl={conversation.avatarUrl}
      />
      <div className="min-w-0 flex-1">
        <p className="flex items-baseline justify-between gap-2">
          <span
            className={
              unreadCount > 0
                ? "truncate text-sm font-bold"
                : "truncate text-sm font-semibold"
            }
          >
            {conversation.name}
          </span>
          {lastAt && conversation.lastMessageAt ? (
            <time
              dateTime={conversation.lastMessageAt}
              className="shrink-0 text-xs text-neutral-600"
            >
              {lastAt}
            </time>
          ) : null}
        </p>
        <p className="flex items-center justify-between gap-2">
          <span className="truncate text-sm text-neutral-600">
            {conversation.lastMessageBody || "Nenhuma mensagem ainda."}
          </span>
          {unreadCount > 0 ? (
            <span className="shrink-0 rounded-full bg-red-700 px-2 py-0.5 text-xs font-bold text-white">
              {unreadCount > 99 ? "99+" : unreadCount}
              <span className="sr-only">
                {unreadCount === 1
                  ? " mensagem não lida"
                  : " mensagens não lidas"}
              </span>
            </span>
          ) : null}
        </p>
      </div>
    </Link>
  );
}

/** Organization logo for adopters; the person's avatar for NGOs. */
function CounterpartyAvatar({
  organizationId,
  avatarUrl,
}: {
  organizationId: string | null;
  avatarUrl: string | null;
}) {
  const organization = useQuery({
    ...organizationOptions(organizationId ?? ""),
    enabled: Boolean(organizationId),
  });
  const logoUrl = organization.data
    ? profileIdentity(organization.data).logoUrl
    : null;
  if (!organizationId)
    return <PersonAvatar url={avatarUrl} className="size-10" />;
  return (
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
  );
}
