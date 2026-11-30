"use client";

import { cn } from "@/components/ui";
import type { LucideIcon } from "lucide-react";
import Link from "next/link";
import type { ComponentType, CSSProperties } from "react";
import styles from "./navigation-feedback.module.css";
import { NavigationTabIcon } from "./navigation-tab-icon";
import { usePressFeedback } from "./use-press-feedback";

type NavigationTabComponentProps = {
  active: boolean;
  avatarUrl: string | null;
};

export type NavigationTab = {
  href: `/${string}`;
  /** Visible label and accessible name for the navigation destination. */
  label: string;
  /** Active only on this exact path, not on the pages below it. */
  isExact?: boolean;
} & (
  | { type: "icon"; icon: LucideIcon }
  | { type: "component"; component: ComponentType<NavigationTabComponentProps> }
);

type NavigationTabLinkProps = {
  tab: NavigationTab;
  pathname: string;
  avatarUrl: string | null;
  unreadCount?: number;
  style?: CSSProperties;
};

/** Shared navigation states, component rendering, and unread-message badges. */
export function NavigationTabLink({
  tab,
  pathname,
  avatarUrl,
  unreadCount = 0,
  style,
}: NavigationTabLinkProps) {
  const pressFeedback = usePressFeedback();
  const active =
    pathname === tab.href ||
    (!tab.isExact && tab.href !== "/" && pathname.startsWith(`${tab.href}/`));

  return (
    <Link
      {...pressFeedback}
      href={tab.href}
      aria-current={active ? "page" : undefined}
      aria-label={tab.type === "component" ? tab.label : undefined}
      style={style}
      className={cn(
        styles.pressTarget,
        "relative flex min-h-11 min-w-0 flex-1 flex-col items-center justify-center gap-0.5 rounded-2xl px-1 py-0.5 text-[10px] font-bold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-tertiary",
        active
          ? "text-accent-tertiary"
          : "text-neutral-600 hover:text-neutral-900",
      )}
    >
      <span className={styles.pressContent}>
        <NavigationTabContent
          tab={tab}
          active={active}
          avatarUrl={avatarUrl}
          unreadCount={unreadCount}
        />
      </span>
      {unreadCount > 0 ? (
        <span className="sr-only"> ({unreadCount} não lidas)</span>
      ) : null}
    </Link>
  );
}

function NavigationTabContent({
  tab,
  active,
  avatarUrl,
  unreadCount,
}: NavigationTabComponentProps & { tab: NavigationTab; unreadCount: number }) {
  return (
    <>
      {/* Anchor the badge to the icon so it stays aligned at any tab width. */}
      <span className="relative inline-flex">
        {tab.type === "component" ? (
          <tab.component active={active} avatarUrl={avatarUrl} />
        ) : (
          <NavigationTabIcon icon={tab.icon} active={active} />
        )}
        {unreadCount > 0 ? (
          <span
            aria-hidden="true"
            className="absolute -top-1 -right-2 flex h-4 min-w-4 items-center justify-center rounded-full bg-red-500 px-1 text-[9px] leading-none font-bold text-white ring-2 ring-white"
          >
            {unreadCount > 9 ? "9+" : unreadCount}
          </span>
        ) : null}
      </span>
      <span className="leading-3">{tab.label}</span>
    </>
  );
}
