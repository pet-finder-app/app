"use client";

import { QueryStatus } from "@/components/backend/query-status";
import { Button, EmptyState, LinkButton, LoadingState } from "@/components/ui";
import { postListOptions, type PostSource } from "@/lib/api/community";
import { useInfiniteQuery } from "@tanstack/react-query";
import { Newspaper } from "lucide-react";
import type { ReactNode } from "react";
import { CommunityPost } from "./community-post";

type PostListProps = {
  source: PostSource;
  /** Message shown when Go returns no posts. */
  emptyMessage: string;
  /** Link each post to its NGO management page. */
  isManaging?: boolean;
  hasOrganizationLink?: boolean;
  /** Controls above the posts, shown only once there are posts. */
  header?: ReactNode;
  /** Control below the empty message, such as creating the first post. */
  emptyAction?: ReactNode;
};

/** Paginated standalone posts from Go, newest first. */
export function PostList({
  source,
  emptyMessage,
  isManaging = false,
  hasOrganizationLink = true,
  header,
  emptyAction,
}: PostListProps) {
  const query = useInfiniteQuery(postListOptions(source));
  const posts = query.data?.pages.flatMap((page) => page.items) ?? [];
  const total = query.data?.pages[0]?.page.total ?? 0;
  return (
    <section aria-label="Publicações" className="flex flex-1 flex-col gap-3">
      <QueryStatus query={query} hasPendingText={false} />
      {query.isPending ? <LoadingState /> : null}
      {query.data && posts.length === 0 ? (
        <EmptyState icon={Newspaper} hidesPageTitle action={emptyAction}>
          {emptyMessage}
        </EmptyState>
      ) : null}
      {header && posts.length > 0 ? header : null}
      {total > 0 ? (
        <p className="text-sm text-neutral-600">
          {total === 1 ? "1 publicação" : `${total} publicações`}
        </p>
      ) : null}
      <ul className="-mx-4 flex flex-col gap-4">
        {posts.map((post) => (
          <li key={post.id}>
            <CommunityPost
              post={post}
              hasOrganizationLink={hasOrganizationLink}
            >
              {isManaging ? (
                <LinkButton
                  size="sm"
                  variant="outline"
                  href={`/ngo/posts/${encodeURIComponent(post.id)}`}
                >
                  Gerenciar
                </LinkButton>
              ) : (
                <LinkButton
                  size="sm"
                  variant="outline"
                  href={`/feed/posts/${encodeURIComponent(post.id)}`}
                >
                  Abrir
                </LinkButton>
              )}
            </CommunityPost>
          </li>
        ))}
      </ul>
      {query.hasNextPage ? (
        <Button
          variant="outline"
          loading={query.isFetchingNextPage}
          onClick={() => void query.fetchNextPage()}
        >
          Carregar mais publicações
        </Button>
      ) : null}
    </section>
  );
}
