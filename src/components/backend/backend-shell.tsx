import { AdminTabBar } from "@/components/admin/admin-tab-bar";
import { AdopterTabBar } from "@/components/adopter/adopter-tab-bar";
import { NotificationsButton } from "@/components/community/notifications-button";
import { NgoTabBar } from "@/components/ngo/ngo-tab-bar";
import { cn, HIDES_PAGE_TITLE_CLASS, PageShell } from "@/components/ui";
import { ChevronLeft } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";

type BackendShellProps = {
  title?: string;
  children: ReactNode;
  organization?: boolean;
  /** Platform administration pages: admin navigation, no notifications. */
  isAdmin?: boolean;
  hasNavigation?: boolean;
  /** Destination of the "Voltar" link at the left edge of the header. */
  backHref?: string;
  /** Shown beside the visible title, such as a status badge; below it with titleMedia. */
  titleAddon?: ReactNode;
  /** Shown before the visible title, such as an organization logo. */
  titleMedia?: ReactNode;
  /** With titleMedia, shown at the opposite edge, such as a profile link. */
  titleAction?: ReactNode;
  /** Keep the title for assistive technology only; tab bar pages already name themselves. */
  isTitleHidden?: boolean;
  /** Edge-to-edge content; children provide their own gutters. */
  isFullBleed?: boolean;
};
export function BackendShell({
  title,
  titleAddon,
  titleMedia,
  titleAction,
  children,
  organization = false,
  isAdmin = false,
  hasNavigation = true,
  backHref,
  isTitleHidden = false,
  isFullBleed = false,
}: BackendShellProps) {
  return (
    <PageShell
      hasActionBar
      isFullBleed={isFullBleed}
      headerLeading={
        backHref ? (
          <Link
            href={backHref}
            className="inline-flex min-h-11 items-center gap-1 rounded-lg px-2 text-sm font-medium text-text focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none"
          >
            <ChevronLeft aria-hidden="true" className="size-5" />
            Voltar
          </Link>
        ) : null
      }
      headerAction={
        hasNavigation && !isAdmin ? (
          <NotificationsButton
            href={
              organization ? "/ngo/notifications" : "/adopter/notifications"
            }
          />
        ) : null
      }
    >
      {title && titleMedia && !isTitleHidden ? (
        <div
          className={cn(
            "flex items-center gap-3",
            isFullBleed && "px-4 pt-6",
            HIDES_PAGE_TITLE_CLASS,
          )}
        >
          {titleMedia}
          <div className="flex min-w-0 flex-1 flex-col items-start gap-1">
            {/* The action lines up with the title, not with the badge below. */}
            <div className="flex w-full items-center justify-between gap-3">
              <h1 className="min-w-0 text-2xl font-bold break-words">
                {title}
              </h1>
              {titleAction ? (
                <div className="shrink-0">{titleAction}</div>
              ) : null}
            </div>
            {titleAddon}
          </div>
        </div>
      ) : title && titleAddon && !isTitleHidden ? (
        <div
          className={cn(
            "flex flex-wrap items-center gap-x-3 gap-y-1",
            isFullBleed && "px-4 pt-6",
            HIDES_PAGE_TITLE_CLASS,
          )}
        >
          <h1 className="text-2xl font-bold">{title}</h1>
          {titleAddon}
        </div>
      ) : title ? (
        <h1
          className={cn(
            isTitleHidden
              ? "sr-only"
              : isFullBleed
                ? "px-4 pt-6 text-2xl font-bold"
                : "text-2xl font-bold",
            HIDES_PAGE_TITLE_CLASS,
          )}
        >
          {title}
        </h1>
      ) : null}
      {children}
      {!hasNavigation ? null : isAdmin ? (
        <AdminTabBar />
      ) : organization ? (
        <NgoTabBar />
      ) : (
        <AdopterTabBar />
      )}
    </PageShell>
  );
}
