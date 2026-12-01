import { Check } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "./cn";

export type SavedNoticeProps = {
  children?: ReactNode;
  className?: string;
};

/** Success confirmation shown next to a form's save action. */
export function SavedNotice({
  children = "Alterações salvas.",
  className,
}: SavedNoticeProps) {
  return (
    <p
      role="status"
      className={cn(
        "flex items-center justify-center gap-1.5 rounded-2xl bg-secondary px-3 py-2 text-sm font-semibold text-foreground",
        className,
      )}
    >
      <Check
        className="size-4 shrink-0 text-accent-tertiary"
        strokeWidth={3}
        aria-hidden="true"
      />
      {children}
    </p>
  );
}
