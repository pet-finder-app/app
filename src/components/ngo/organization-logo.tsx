import { PawIcon } from "@/components/brand/paw-icon";
import { cn } from "@/components/ui";
import Image from "next/image";

type OrganizationLogoProps = {
  /** Proxied Go media URL, as returned by `organizationIdentity`. */
  url: string | null;
  /** Size; defaults to 56px. */
  className?: string;
  /** Rendered width for the image loader. */
  sizes?: string;
};

/** Round organization logo, or a paw when the organization has none. */
export function OrganizationLogo({
  url,
  className = "size-14",
  sizes = "56px",
}: OrganizationLogoProps) {
  return (
    <span
      className={cn(
        "relative flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-secondary",
        className,
      )}
    >
      {url ? (
        <Image src={url} alt="" fill sizes={sizes} className="object-cover" />
      ) : (
        <PawIcon className="size-6" />
      )}
    </span>
  );
}
