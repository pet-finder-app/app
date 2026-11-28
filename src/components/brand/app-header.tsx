import type { ReactNode } from "react";

type AppHeaderProps = {
  /** Control shown at the left edge, such as a back link. */
  leading?: ReactNode;
  /** Control shown at the right edge, such as the notifications bell. */
  action?: ReactNode;
};

/** Fixed application wordmark, including the device's top safe area. */
export function AppHeader({ leading, action }: AppHeaderProps) {
  return (
    <header className="fixed inset-x-0 top-0 z-30 border-b border-border-light bg-white pt-[env(safe-area-inset-top)]">
      <div className="relative mx-auto flex h-12 max-w-lg items-center justify-center px-4">
        {leading ? (
          <div className="absolute inset-y-0 left-2 flex items-center">
            {leading}
          </div>
        ) : null}
        <span
          aria-label="Petfinder"
          className="inline-flex min-h-11 items-center font-[family-name:var(--font-montserrat)] text-xl tracking-[-0.04em] whitespace-nowrap"
        >
          <span className="font-black text-primary">PET</span>
          <span className="font-light text-text italic">FINDER.</span>
        </span>
        {action ? (
          <div className="absolute inset-y-0 right-2 flex items-center">
            {action}
          </div>
        ) : null}
      </div>
    </header>
  );
}
