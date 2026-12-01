"use client";
import { ActionBar, Button, FormError, Input, cn } from "@/components/ui";
import { ApiError } from "@/lib/api/client";
import { communityMutations } from "@/lib/api/community";
import { apiMutations, sendMessageRequest } from "@/lib/api/mutations";
import { messageHistoryOptions } from "@/lib/api/queries";
import {
  addMessageToHistory,
  useChatSocket,
  type ChatSendResult,
} from "@/lib/api/use-chat-socket";
import {
  useInfiniteQuery,
  useMutation,
  useQueryClient,
} from "@tanstack/react-query";
import { Loader2, SendHorizontal } from "lucide-react";
import {
  Fragment,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type FormEvent,
} from "react";
import { useConversationSummary } from "./conversation-header";
import { QueryStatus } from "./query-status";

/** Wait for bursts of real-time messages before advancing the read cursor. */
const READ_DEBOUNCE_MS = 1_000;

const CONNECTION_LABELS = {
  connecting: "Conectando…",
  open: "Conectado em tempo real",
  offline: "Sem conexão em tempo real; atualizando periodicamente.",
  closed: null,
} as const;

type ChatThreadProps = {
  id: string;
  userId: string; /** NGO context the conversation is listed under. */
  organizationId?: string;
};
const timeFormat = new Intl.DateTimeFormat("pt-BR", {
  hour: "2-digit",
  minute: "2-digit",
});
const dayFormat = new Intl.DateTimeFormat("pt-BR", {
  day: "numeric",
  month: "long",
});
const dayWithYearFormat = new Intl.DateTimeFormat("pt-BR", {
  day: "numeric",
  month: "long",
  year: "numeric",
});

/** Local calendar day, used to group messages. */
function dayKey(date: Date) {
  return `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`;
}

/** "Hoje", "Ontem", or the date; the year only appears for other years. */
function dayLabel(date: Date, now: Date) {
  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  if (dayKey(date) === dayKey(now)) return "Hoje";
  if (dayKey(date) === dayKey(yesterday)) return "Ontem";
  return (
    date.getFullYear() === now.getFullYear() ? dayFormat : dayWithYearFormat
  ).format(date);
}

/** Same sender within the same displayed minute. */
function isSameBurst(
  a: { senderId: string | null; createdAt: string | null },
  b: { senderId: string | null; createdAt: string | null } | undefined,
) {
  if (
    !b ||
    !a.senderId ||
    !a.createdAt ||
    !b.createdAt ||
    a.senderId !== b.senderId
  )
    return false;
  const first = new Date(a.createdAt);
  const second = new Date(b.createdAt);
  return (
    dayKey(first) === dayKey(second) &&
    timeFormat.format(first) === timeFormat.format(second)
  );
}

/**
 * Marks where each local day starts and which message closes a burst (same
 * sender, same minute); only that one shows its time. Messages without a
 * timestamp stay in the current day group.
 */
function buildTimeline<
  T extends { senderId: string | null; createdAt: string | null },
>(messages: T[]) {
  let currentDay: string | null = null;
  return messages.map((message, index) => {
    const sentAt = message.createdAt ? new Date(message.createdAt) : null;
    const day = sentAt ? dayKey(sentAt) : currentDay;
    const startsDay = sentAt !== null && day !== currentDay;
    currentDay = day;
    const next = messages[index + 1];
    const continuesBurst = isSameBurst(message, messages[index - 1]);
    const showsTime = !isSameBurst(message, next);
    return { message, sentAt, startsDay, continuesBurst, showsTime };
  });
}

export function ChatThread({ id, userId, organizationId }: ChatThreadProps) {
  const client = useQueryClient();
  const summary = useConversationSummary(id, organizationId);
  // Go refuses messages once a request is closed (withdrawn, rejected or
  // cancelled); a 403 on send means the same thing for a stale summary.
  const isClosed = Boolean(summary.data && summary.data.status !== "open");
  // Closed conversations stay readable but get no live channel or polling.
  // Without a summary (not listed, or failed) the socket still tries.
  const socket = useChatSocket(id, summary.isPending ? undefined : isClosed);
  const query = useInfiniteQuery(
    messageHistoryOptions(
      id,
      socket.status === "open" || socket.status === "closed",
    ),
  );
  const scrollSnapshot = useRef<{ height: number; top: number } | null>(null);
  const newestMessage = useRef<string | null>(null);
  const shouldScrollToEnd = useRef(false);
  const mutation = useMutation({
    ...apiMutations.sendMessage(),
    // The socket is preferred; REST keeps sending possible while it reconnects.
    mutationFn: async (input: {
      id: string;
      text: string;
    }): Promise<ChatSendResult> => {
      if (socket.status === "open") return socket.send(input.text);
      return sendMessageRequest(input);
    },
    onMutate: () => {
      shouldScrollToEnd.current = true;
    },
    onError: () => {
      shouldScrollToEnd.current = false;
    },
    onSuccess: (result) => {
      addMessageToHistory(client, id, result.message);
      setText("");
    },
  });
  const [text, setText] = useState("");
  const messages = Array.from(
    new Map(
      (query.data?.pages.flatMap((page) => page.items) ?? []).map((message) => [
        message.id,
        message,
      ]),
    ).values(),
  ).reverse();
  const timeline = buildTimeline(messages);
  const latestMessageId = messages.at(-1)?.id;
  const { mutate: markRead } = useMutation(
    communityMutations.markConversationRead(),
  );
  const lastReadMessage = useRef<string | null>(null);
  // Mark the newest rendered message read while the page is visible. Go keeps
  // the furthest cursor, so a late or repeated request never regresses it.
  useEffect(() => {
    if (!latestMessageId || latestMessageId === lastReadMessage.current) return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const schedule = () => {
      clearTimeout(timer);
      if (document.visibilityState !== "visible") return;
      timer = setTimeout(() => {
        markRead(
          { conversationId: id, messageId: latestMessageId },
          {
            onSuccess: () => {
              lastReadMessage.current = latestMessageId;
            },
          },
        );
      }, READ_DEBOUNCE_MS);
    };
    schedule();
    document.addEventListener("visibilitychange", schedule);
    return () => {
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", schedule);
    };
  }, [id, latestMessageId, markRead]);
  useLayoutEffect(() => {
    if (scrollSnapshot.current && !query.isFetchingNextPage) {
      const snapshot = scrollSnapshot.current;
      window.scrollTo({
        top: snapshot.top + document.body.scrollHeight - snapshot.height,
      });
      scrollSnapshot.current = null;
    } else if (latestMessageId && latestMessageId !== newestMessage.current) {
      if (
        newestMessage.current === null ||
        shouldScrollToEnd.current ||
        window.innerHeight + window.scrollY >= document.body.scrollHeight - 200
      )
        window.scrollTo({ top: document.body.scrollHeight });
      shouldScrollToEnd.current = false;
    }
    if (latestMessageId) newestMessage.current = latestMessageId;
  }, [latestMessageId, query.data, query.isFetchingNextPage]);
  function handleLoadOlder() {
    scrollSnapshot.current = {
      height: document.body.scrollHeight,
      top: window.scrollY,
    };
    void query.fetchNextPage({ cancelRefetch: false });
  }
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (text.trim() && !mutation.isPending)
      mutation.mutate({ id, text: text.trim() });
  }
  return (
    <>
      <QueryStatus query={query} />
      {CONNECTION_LABELS[socket.status] ? (
        <p role="status" className="text-center text-xs text-neutral-600">
          {CONNECTION_LABELS[socket.status]}
        </p>
      ) : null}
      {query.hasNextPage ? (
        <Button
          variant="outline"
          loading={query.isFetchingNextPage}
          disabled={query.isFetching}
          onClick={handleLoadOlder}
        >
          Carregar mensagens anteriores
        </Button>
      ) : null}
      <ul
        aria-live="polite"
        aria-label="Mensagens"
        className="flex flex-col gap-1"
      >
        {timeline.map(
          ({ message, sentAt, startsDay, continuesBurst, showsTime }) => {
            const isOwn = message.senderId === userId;
            return (
              <Fragment key={message.id}>
                {startsDay ? (
                  <li className="flex justify-center py-1">
                    <time
                      dateTime={message.createdAt?.slice(0, 10)}
                      className="rounded-full bg-neutral-100 px-3 py-1 text-xs font-semibold text-neutral-600"
                    >
                      {sentAt ? dayLabel(sentAt, new Date()) : null}
                    </time>
                  </li>
                ) : null}
                <li
                  className={cn(
                    "flex flex-col gap-0.5",
                    isOwn ? "items-end" : "items-start",
                    // Balloons of one burst sit close; a new burst gets air.
                    !continuesBurst && "mt-2",
                  )}
                >
                  <p
                    className={cn(
                      "max-w-[85%] rounded-2xl px-3 py-2 break-words whitespace-pre-wrap",
                      isOwn ? "bg-primary" : "bg-secondary",
                    )}
                  >
                    {message.body}
                  </p>
                  {showsTime && sentAt && message.createdAt ? (
                    <time
                      dateTime={message.createdAt}
                      className="px-1 text-xs text-neutral-600"
                    >
                      {timeFormat.format(sentAt)}
                    </time>
                  ) : null}
                </li>
              </Fragment>
            );
          },
        )}
      </ul>
      <ActionBar className="border-t-0! pt-2! shadow-none!">
        {isClosed ||
        (mutation.error instanceof ApiError &&
          mutation.error.status === 403) ? (
          <p
            role="status"
            className="rounded-2xl bg-secondary px-4 py-3 text-center text-sm"
          >
            Esta conversa foi encerrada. Não é possível enviar novas mensagens.
          </p>
        ) : (
          <form onSubmit={submit} className="flex flex-col gap-2">
            {/* Stays mounted for announcements but takes no space while empty. */}
            <FormError
              id="message-send-error"
              className={mutation.error ? undefined : "sr-only"}
            >
              {mutation.error?.message}
            </FormError>
            {mutation.data?.warning ? (
              <p role="status">A mensagem recebeu um aviso de moderação.</p>
            ) : null}
            <Input
              id="message"
              label="Mensagem"
              isLabelHidden
              placeholder="Mensagem"
              autoComplete="off"
              maxLength={5000}
              value={text}
              onChange={(event) => setText(event.target.value)}
              trailing={
                <button
                  type="submit"
                  aria-label="Enviar mensagem"
                  aria-busy={mutation.isPending || undefined}
                  disabled={!text.trim() || mutation.isPending}
                  className="flex size-9 items-center justify-center rounded-full bg-primary text-neutral-900 focus-visible:ring-2 focus-visible:ring-primary/40 focus-visible:outline-none disabled:bg-neutral-100 disabled:text-neutral-400 motion-safe:transition-transform motion-safe:active:scale-90"
                >
                  {mutation.isPending ? (
                    <Loader2
                      className="size-4 animate-spin motion-reduce:animate-none"
                      aria-hidden="true"
                    />
                  ) : (
                    <SendHorizontal className="size-4" aria-hidden="true" />
                  )}
                </button>
              }
            />
          </form>
        )}
      </ActionBar>
    </>
  );
}
