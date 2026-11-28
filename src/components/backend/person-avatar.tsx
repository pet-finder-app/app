import { cn } from "@/components/ui";
import { UserRound } from "lucide-react";
import Image from "next/image";
import { servedImageHref } from "./labels";

type PersonAvatarProps = {
  /** Go media URL of the person's avatar, or empty when none is set. */
  url: string | null | undefined;
  /** Size utility, such as `size-10`. */
  className: string;
};

/** Round profile photo with a person icon when Go has none to serve. */
export function PersonAvatar({ url, className }: PersonAvatarProps) {
  const href = servedImageHref(url);
  return (
    <span
      className={cn(
        "relative flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-secondary text-neutral-600",
        className,
      )}
    >
      {href ? (
        <Image
          unoptimized
          src={href}
          alt=""
          fill
          sizes="64px"
          className="object-cover"
        />
      ) : (
        <UserRound className="size-1/2" aria-hidden="true" />
      )}
    </span>
  );
}
