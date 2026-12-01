import { MutationCache, QueryCache, QueryClient } from "@tanstack/react-query";
import { ApiError } from "./client";
import { queryKeys } from "./keys";
import type {} from "./meta";

export type QueryClientHooks = {
  /** Server-rendered data may have changed (e.g. refresh the router). */
  onServerDataChanged?: () => void;
  /** A mutation succeeded with a confirmation to show. */
  onSuccessMessage?: (message: string) => void;
  /** A visitor (or expired session) tried an action that needs an account. */
  onAuthenticationRequired?: () => void;
};

export function createQueryClient(hooks: QueryClientHooks = {}): QueryClient {
  const client = new QueryClient({
    queryCache: new QueryCache({
      onError: (error) => {
        if (
          error instanceof ApiError &&
          error.isInternal &&
          error.isAuthenticationFailure
        )
          client.setQueryData(queryKeys.session, null);
      },
    }),
    mutationCache: new MutationCache({
      onError: (error, _variables, _context, mutation) => {
        if (
          !mutation.meta?.isPublic &&
          error instanceof ApiError &&
          error.isInternal &&
          error.isAuthenticationFailure
        ) {
          client.setQueryData(queryKeys.session, null);
          hooks.onAuthenticationRequired?.();
        }
      },
      onSuccess: async (_data, _variables, _context, mutation) => {
        if (mutation.meta?.successMessage)
          hooks.onSuccessMessage?.(mutation.meta.successMessage);
        if (mutation.meta?.resetsSession) {
          await client.cancelQueries();
          client.clear();
          return;
        }
        const keys = mutation.meta?.invalidates ?? [];
        // Composed queries may read other related caches during their refetch.
        // Mark every dependency stale before starting any of those reads.
        await Promise.all(
          keys.map((queryKey) =>
            client.invalidateQueries({ queryKey, refetchType: "none" }),
          ),
        );
        if (!keys.length) return;
        // Refetch in the background: awaiting here would keep the mutation
        // pending (open sheets, loading buttons) until every related list has
        // reloaded. Mutations that change what is on screen write Go's
        // response into the cache themselves before this runs.
        void Promise.all(
          keys.map((queryKey) =>
            client.refetchQueries({ queryKey, type: "active" }),
          ),
        ).then(() => {
          // Pages also render Go data on the server (statuses, headers,
          // badges); without this they stay stale until a reload.
          hooks.onServerDataChanged?.();
        });
      },
    }),
    defaultOptions: {
      queries: {
        staleTime: 15_000,
        retry: (count, error) =>
          !(error instanceof ApiError && error.status < 500) && count < 2,
      },
      mutations: { retry: false },
    },
  });
  return client;
}
