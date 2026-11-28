import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "./cn";

export type EmptyStateProps = {
  icon: LucideIcon;
  children: ReactNode;
  /** Visually hide the page title while this state fills the page; it stays available to assistive technology. */
  hidesPageTitle?: boolean;
  /** Control below the message, such as a button to create the first item. */
  action?: ReactNode;
  className?: string;
};

/** Marker that page titles watch to hide themselves while the page is empty. */
export const HIDES_PAGE_TITLE_CLASS =
  "[main:has([data-hides-page-title])_&]:sr-only";

/** Greyed-out icon and message centered in the space left on the page. */
export function EmptyState({
  icon: Icon,
  children,
  hidesPageTitle = false,
  action,
  className,
}: EmptyStateProps) {
  return (
    <div
      data-hides-page-title={hidesPageTitle || undefined}
      className={cn(
        "flex flex-1 flex-col items-center justify-center gap-3 px-4 py-8 text-center text-sm text-neutral-600",
        className,
      )}
    >
      <Icon
        className="size-10 text-neutral-400"
        strokeWidth={1.75}
        aria-hidden="true"
      />
      <p>{children}</p>
      {action ? <div className="mt-2">{action}</div> : null}
    </div>
  );
}
