"use client";

import { SPECIES_LABELS } from "@/components/animals/animal-labels";
import { LocationButton } from "@/components/location/location-button";
import { Button, cn } from "@/components/ui";
import { ANIMAL_SPECIES, type AnimalSpecies } from "@/lib/api/animals";
import { ArrowLeft, EyeOff, Grid2X2, ScrollText } from "lucide-react";
import { useEffect, useRef, useState, type Ref } from "react";
import styles from "./home-feed-filters.module.css";

export type FeedDisplayMode = "scroll" | "grid";

type HomeFeedFiltersProps = {
  ref?: Ref<HTMLDivElement>;
  onReturnToGrid?: () => void;
  displayMode: FeedDisplayMode;
  onDisplayModeChange: (mode: FeedDisplayMode) => void;
  showHidden: boolean;
  onShowHiddenChange: (show: boolean) => void;
  isLocationActive: boolean;
  isLocationEnabled: boolean;
  onLocationEnabledChange?: (enabled: boolean) => void;
  species?: AnimalSpecies | null;
  /** Shows the species chips when discovery supports the filter. */
  onSpeciesChange?: (species: AnimalSpecies | null) => void;
};

const SPECIES_OPTIONS: { value: AnimalSpecies | null; label: string }[] = [
  { value: null, label: "Todas" },
  ...ANIMAL_SPECIES.map((value) => ({ value, label: SPECIES_LABELS[value] })),
];

const SPECIES_BUTTON_CLASS =
  "min-h-7! shrink-0 px-3! py-0! text-[11px]! active:scale-100! data-[selected=true]:font-bold";

const MODE_BUTTON_CLASS =
  "relative z-10 h-full! min-h-6! gap-1! border-0! bg-transparent! px-2! py-0! text-[11px]! shadow-none! active:scale-100!";

export function HomeFeedFilters({
  ref,
  onReturnToGrid,
  displayMode,
  onDisplayModeChange,
  showHidden,
  onShowHiddenChange,
  isLocationActive,
  isLocationEnabled,
  onLocationEnabledChange,
  species = null,
  onSpeciesChange,
}: HomeFeedFiltersProps) {
  return (
    <div
      ref={ref}
      aria-label="Filtros do feed"
      className="sticky top-[calc(3rem+env(safe-area-inset-top))] z-20 grid grid-cols-[2rem_minmax(0,1fr)_2rem] items-center gap-2 border-b border-border-light bg-white px-3 py-2 text-text"
    >
      <LocationButton
        active={isLocationActive}
        appearance="filter"
        initialEnabled={isLocationEnabled}
        onEnabledChange={onLocationEnabledChange}
      />
      {onReturnToGrid ? (
        <Button
          variant="filter"
          size="md"
          onClick={onReturnToGrid}
          className="h-8! min-h-8! gap-1.5! py-0! text-[11px]!"
        >
          <ArrowLeft className="size-3.5" aria-hidden="true" />
          Voltar à grade
        </Button>
      ) : (
        <div
          role="group"
          aria-label="Modo de exibição"
          className={styles.modeSwitch}
          data-mode={displayMode}
        >
          <span aria-hidden="true" className={styles.selection} />
          <Button
            variant="filter"
            size="md"
            aria-pressed={displayMode === "scroll"}
            onClick={() => onDisplayModeChange("scroll")}
            className={cn(MODE_BUTTON_CLASS, styles.modeButton)}
          >
            <ScrollText className="size-3.5 shrink-0" aria-hidden="true" />
            Rolagem
          </Button>
          <Button
            variant="filter"
            size="md"
            aria-pressed={displayMode === "grid"}
            onClick={() => onDisplayModeChange("grid")}
            className={cn(MODE_BUTTON_CLASS, styles.modeButton)}
          >
            <Grid2X2 className="size-3.5 shrink-0" aria-hidden="true" />
            Grade
          </Button>
        </div>
      )}
      <Button
        variant="filter"
        size="md"
        role="switch"
        aria-label="Mostrar ocultos"
        aria-checked={showHidden}
        title="Mostrar ocultos"
        onClick={() => onShowHiddenChange(!showHidden)}
        className="size-8! min-h-8! p-0!"
      >
        <EyeOff className="size-3.5" aria-hidden="true" />
      </Button>
      {onSpeciesChange && !onReturnToGrid ? (
        <SpeciesChips species={species} onSpeciesChange={onSpeciesChange} />
      ) : null}
    </div>
  );
}

type SpeciesChipsProps = {
  species: AnimalSpecies | null;
  onSpeciesChange: (species: AnimalSpecies | null) => void;
};

/** Sideways-scrolling species row; the right edge fades while more chips follow. */
function SpeciesChips({ species, onSpeciesChange }: SpeciesChipsProps) {
  const rowRef = useRef<HTMLDivElement>(null);
  const [hasMoreRight, setHasMoreRight] = useState(true);

  function updateEdge() {
    const row = rowRef.current;
    if (!row) return;
    setHasMoreRight(row.scrollLeft + row.clientWidth < row.scrollWidth - 1);
  }

  useEffect(() => {
    const row = rowRef.current;
    if (!row) return;
    const observer = new ResizeObserver(updateEdge);
    observer.observe(row);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      ref={rowRef}
      role="group"
      aria-label="Espécie"
      onScroll={updateEdge}
      className={cn(
        "col-span-3 -mx-3 flex [scrollbar-width:none] gap-1.5 overflow-x-auto px-3",
        // A long fade on the right makes it clear the row scrolls; it lifts
        // once the last chip is fully in view.
        hasMoreRight &&
          "[mask-image:linear-gradient(to_right,black_calc(100%_-_5rem),rgb(0_0_0/0.35)_calc(100%_-_2rem),transparent)]",
      )}
    >
      {SPECIES_OPTIONS.map((option) => (
        <Button
          key={option.value ?? "all"}
          variant="filter"
          size="sm"
          aria-pressed={species === option.value}
          data-selected={species === option.value}
          onClick={() => onSpeciesChange(option.value)}
          className={SPECIES_BUTTON_CLASS}
        >
          {option.label}
        </Button>
      ))}
    </div>
  );
}
