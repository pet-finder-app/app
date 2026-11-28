import type { HTMLAttributes } from "react";
import { cn } from "./cn";

export type BadgeTone =
  "neutral" | "info" | "success" | "warning" | "danger" | "outline";
export type BadgeSize = "sm" | "md";

const tones: Record<BadgeTone, string> = {
  neutral: "bg-blue-400 text-neutral-900",
  info: "bg-sky-100 text-sky-800",
  success: "bg-green-100 text-green-800",
  warning: "bg-amber-100 text-amber-800",
  danger: "bg-red-100 text-red-800",
  /** Neutral metadata tag for species, breed, or age; not a status indicator. */
  outline: "border border-neutral-900 bg-white text-neutral-900",
};

const sizes: Record<BadgeSize, string> = {
  sm: "px-2 py-0.5 text-[11px]",
  md: "px-3 py-1 text-xs",
};

export type BadgeProps = HTMLAttributes<HTMLSpanElement> & {
  tone?: BadgeTone;
  size?: BadgeSize;
};

/** Compact status badge with no border or shadow by default. */
export function Badge({
  tone = "neutral",
  size = "md",
  className,
  ...props
}: BadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full font-bold",
        tones[tone],
        sizes[size],
        className,
      )}
      {...props}
    />
  );
}
