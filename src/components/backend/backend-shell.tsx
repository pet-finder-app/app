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
  hasNavigation?: boolean;
  /** Destination of the "Voltar" link at the left edge of the header. */
  backHref?: string;
  /** Shown beside the visible title, such as a status badge. */
  titleAddon?: ReactNode;
  /** Keep the title for assistive technology only; tab bar pages already name themselves. */
  isTitleHidden?: boolean;
  /** Edge-to-edge content; children provide their own gutters. */
  isFullBleed?: boolean;
};
export function BackendShell({
  title,
  titleAddon,
  children,
  organization = false,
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
        hasNavigation ? (
          <NotificationsButton
            href={
              organization ? "/ngo/notifications" : "/adopter/notifications"
            }
          />
        ) : null
      }
    >
      {title && titleAddon && !isTitleHidden ? (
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
      {hasNavigation ? organization ? <NgoTabBar /> : <AdopterTabBar /> : null}
    </PageShell>
  );
}
