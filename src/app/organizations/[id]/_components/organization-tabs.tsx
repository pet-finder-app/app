"use client";

import { PostList } from "@/components/community/post-list";
import { cn } from "@/components/ui";
import { Newspaper, PawPrint, type LucideIcon } from "lucide-react";
import { useQueryStates } from "nuqs";
import { useRef, type KeyboardEvent } from "react";
import { OrganizationAnimalGrid } from "./organization-animal-grid";
import {
  ORGANIZATION_TABS,
  organizationProfileParams,
  type OrganizationTab,
} from "./search-params";

const TAB_LABELS: Record<OrganizationTab, { label: string; icon: LucideIcon }> =
  {
    animals: { label: "Animais", icon: PawPrint },
    posts: { label: "Publicações", icon: Newspaper },
  };

type OrganizationTabsProps = { organizationId: string };

/** Animals and posts of a verified organization, switched through the `tab` URL parameter. */
export function OrganizationTabs({ organizationId }: OrganizationTabsProps) {
  const [{ tab }, setParams] = useQueryStates(organizationProfileParams, {
    history: "replace",
    scroll: false,
  });
  const tabRefs = useRef<Partial<Record<OrganizationTab, HTMLButtonElement>>>(
    {},
  );

  function handleKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    const step =
      event.key === "ArrowRight" ? 1 : event.key === "ArrowLeft" ? -1 : 0;
    if (!step) return;
    event.preventDefault();
    const index = ORGANIZATION_TABS.indexOf(tab);
    const next =
      ORGANIZATION_TABS[
        (index + step + ORGANIZATION_TABS.length) % ORGANIZATION_TABS.length
      ];
    void setParams({ tab: next });
    tabRefs.current[next]?.focus();
  }

  return (
    <div className="flex flex-1 flex-col">
      <div
        role="tablist"
        aria-label="Conteúdo da ONG"
        onKeyDown={handleKeyDown}
        className="-mx-4 mb-4 grid grid-cols-2 border-b border-border-light"
      >
        {ORGANIZATION_TABS.map((value) => {
          const { label, icon: Icon } = TAB_LABELS[value];
          const isSelected = tab === value;
          return (
            <button
              key={value}
              ref={(element) => {
                if (element) tabRefs.current[value] = element;
              }}
              type="button"
              role="tab"
              id={`organization-tab-${value}`}
              aria-selected={isSelected}
              aria-controls={`organization-panel-${value}`}
              tabIndex={isSelected ? 0 : -1}
              onClick={() => void setParams({ tab: value })}
              className={cn(
                "-mb-px flex min-h-11 items-center justify-center gap-2 border-b-2 text-sm font-medium focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-accent-tertiary",
                isSelected
                  ? "border-accent-tertiary text-accent-tertiary"
                  : "border-transparent text-neutral-600 hover:text-text",
              )}
            >
              <Icon
                className="size-4"
                fill={isSelected ? "currentColor" : "none"}
                aria-hidden="true"
              />
              {label}
            </button>
          );
        })}
      </div>
      <div
        role="tabpanel"
        id={`organization-panel-${tab}`}
        aria-labelledby={`organization-tab-${tab}`}
        className="flex flex-1 flex-col"
      >
        {tab === "animals" ? (
          <OrganizationAnimalGrid organizationId={organizationId} />
        ) : (
          <PostList
            source={{ kind: "organization", organizationId }}
            emptyMessage="Esta ONG ainda não publicou nada."
            hasOrganizationLink={false}
          />
        )}
      </div>
    </div>
  );
}
