import { BackendShell } from "@/components/backend/backend-shell";
import { PawIcon } from "@/components/brand/paw-icon";
import {
  FollowButton,
  FollowerCount,
} from "@/components/community/follow-button";
import { loadOrganization } from "@/components/community/load-post";
import { profileIdentity } from "@/components/community/organization-identity";
import { ReportButton } from "@/components/community/report-button";
import { OrganizationStatusBadge } from "@/components/ngo/organization-status-badge";
import { iconSize, LinkButton } from "@/components/ui";
import { authUrl } from "@/lib/auth-redirect";
import { getCurrentOrganization, getOptionalUser } from "@/lib/backend/server";
import { Globe, MapPin, Users } from "lucide-react";
import type { Metadata } from "next";
import Image from "next/image";
import { OrganizationTabs } from "./_components/organization-tabs";

type PageProps = { params: Promise<{ id: string }> };

export async function generateMetadata({
  params,
}: PageProps): Promise<Metadata> {
  const { id } = await params;
  const organization = await loadOrganization(id);
  return { title: organization.name };
}

/** Only http(s) websites become links; the label drops the protocol. */
function websiteLink(value: string | null) {
  if (!value) return null;
  try {
    const url = new URL(
      /^[a-z][a-z\d+.-]*:/i.test(value) ? value : `https://${value}`,
    );
    if (url.protocol !== "http:" && url.protocol !== "https:") return null;
    return {
      href: url.toString(),
      label: `${url.host}${url.pathname === "/" ? "" : url.pathname}`,
    };
  } catch {
    return null;
  }
}

export default async function Page({ params }: PageProps) {
  const { id } = await params;
  // Public: visitors read the profile; following or liking leads to login.
  const user = await getOptionalUser();
  // Opening a profile keeps the navigation of the selected NGO, if any.
  const currentOrganization = user ? await getCurrentOrganization() : null;
  const returnTo = `/organizations/${encodeURIComponent(id)}`;
  const organization = await loadOrganization(id);
  const identity = profileIdentity(organization);
  const isVerified = organization.verificationStatus === "verified";
  const place = [organization.location?.city, organization.location?.state]
    .filter(Boolean)
    .join(" · ");
  const website = websiteLink(organization.officialChannels.website);
  return (
    <BackendShell
      organization={Boolean(currentOrganization)}
      hasNavigation={Boolean(user)}
    >
      {user ? null : (
        <div className="flex items-center justify-between gap-3 rounded-2xl bg-secondary p-3 text-sm">
          <span>Conheça as ONGs verificadas do Petfinder.</span>
          <LinkButton
            href={authUrl("/login", returnTo)}
            size="sm"
            variant="outline"
          >
            Entrar
          </LinkButton>
        </div>
      )}
      <header className="flex flex-col gap-3">
        <div className="flex items-center gap-3">
          <span className="relative flex size-16 shrink-0 items-center justify-center overflow-hidden rounded-full bg-secondary">
            {identity.logoUrl ? (
              <Image
                src={identity.logoUrl}
                alt=""
                fill
                sizes="64px"
                className="object-cover"
              />
            ) : (
              <PawIcon className="size-7" />
            )}
          </span>
          <div className="min-w-0 flex-1">
            <h1 className="truncate text-xl font-bold">{organization.name}</h1>
            {identity.nickname ? (
              <p className="truncate text-sm text-neutral-600">
                @{identity.nickname}
              </p>
            ) : null}
          </div>
          {isVerified ? (
            <div className="shrink-0">
              {user ? (
                <FollowButton
                  organizationId={organization.id}
                  hasCount={false}
                />
              ) : (
                <LinkButton href={authUrl("/login", returnTo)} size="sm">
                  Entrar para seguir
                </LinkButton>
              )}
            </div>
          ) : null}
        </div>
        {organization.description ? (
          <p className="text-sm leading-relaxed whitespace-pre-line">
            {organization.description}
          </p>
        ) : null}
        <ul className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-sm text-neutral-600">
          <li>
            <OrganizationStatusBadge status={organization.verificationStatus} />
          </li>
          {place ? (
            <li className="inline-flex items-center gap-1">
              <MapPin className={iconSize.md} aria-hidden="true" />
              {place}
            </li>
          ) : null}
          {website ? (
            <li className="inline-flex min-w-0 items-center gap-1">
              <Globe className={iconSize.md} aria-hidden="true" />
              <a
                href={website.href}
                target="_blank"
                rel="noopener noreferrer"
                className="truncate font-medium text-text underline-offset-2 hover:underline focus-visible:outline-2 focus-visible:outline-accent-tertiary"
              >
                {website.label}
              </a>
            </li>
          ) : null}
          {isVerified ? (
            <li className="inline-flex items-center gap-1">
              <Users className={iconSize.md} aria-hidden="true" />
              <FollowerCount organizationId={organization.id} />
            </li>
          ) : null}
        </ul>
        {!user || currentOrganization?.id === organization.id ? null : (
          <ReportButton targetType="organization" targetId={organization.id} />
        )}
      </header>
      {isVerified ? (
        <OrganizationTabs organizationId={organization.id} />
      ) : (
        <p role="note" className="text-sm text-neutral-600">
          Esta ONG ainda não foi verificada; seguidores, animais e publicações
          ficam disponíveis após a verificação.
        </p>
      )}
    </BackendShell>
  );
}
