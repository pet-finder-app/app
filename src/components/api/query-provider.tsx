"use client";

import { createQueryClient } from "@/lib/api/query-client";
import { loginUrl } from "@/lib/auth-redirect";
import { QueryClientProvider } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";

type QueryProviderProps = { children: ReactNode };

const TOAST_DURATION_MS = 3_500;

export function QueryProvider({ children }: QueryProviderProps) {
  // The App Router instance is stable across renders, so the client created
  // once can keep calling it.
  const router = useRouter();
  const [message, setMessage] = useState<{ text: string; id: number } | null>(
    null,
  );
  const [client] = useState(() =>
    createQueryClient({
      onServerDataChanged: () => router.refresh(),
      onSuccessMessage: (text) => setMessage({ text, id: Date.now() }),
      // Public pages let visitors try personal actions; sign in and return.
      onAuthenticationRequired: () => {
        const { pathname, search, hash } = window.location;
        router.push(loginUrl(`${pathname}${search}${hash}`));
      },
    }),
  );
  useEffect(() => {
    if (!message) return;
    const timer = setTimeout(() => setMessage(null), TOAST_DURATION_MS);
    return () => clearTimeout(timer);
  }, [message]);
  return (
    <QueryClientProvider client={client}>
      {children}
      <div
        role="status"
        aria-live="polite"
        className="pointer-events-none fixed inset-x-0 bottom-[calc(5rem+env(safe-area-inset-bottom))] z-50 flex justify-center px-4"
      >
        {message ? (
          <p
            key={message.id}
            className="rounded-full bg-neutral-900 px-4 py-2 text-sm font-medium text-white shadow-lg"
          >
            {message.text}
          </p>
        ) : null}
      </div>
    </QueryClientProvider>
  );
}
