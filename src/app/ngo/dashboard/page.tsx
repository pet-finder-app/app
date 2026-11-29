import { OrganizationAnalyticsPanel } from "@/components/animals/organization-analytics-panel";
import { BackendShell } from "@/components/backend/backend-shell";
import { OrganizationSelection } from "@/components/backend/organization-selection";
import { profileIdentity } from "@/components/community/organization-identity";
import { OrganizationLogo } from "@/components/ngo/organization-logo";
import { OrganizationStatusBadge } from "@/components/ngo/organization-status-badge";
import { LinkButton } from "@/components/ui";
import {
  getCurrentMembership,
  getCurrentOrganization,
  getCurrentUser,
} from "@/lib/backend/server";

export default async function Page() {
  await getCurrentUser();
  const organization = await getCurrentOrganization();
  const membership = await getCurrentMembership();
  return (
    <BackendShell
      title={organization?.name ?? "Organizações"}
      titleAddon={
        organization ? (
          <OrganizationStatusBadge status={organization.verificationStatus} />
        ) : null
      }
      titleMedia={
        organization ? (
          <OrganizationLogo url={profileIdentity(organization).logoUrl} />
        ) : null
      }
      titleAction={
        organization ? (
          <LinkButton
            href={`/organizations/${encodeURIComponent(organization.id)}`}
            variant="outline"
            size="sm"
          >
            Ver perfil
          </LinkButton>
        ) : null
      }
      organization
    >
      {organization ? (
        <>
          {organization.description ? (
            <p className="leading-relaxed whitespace-pre-line">
              {organization.description}
            </p>
          ) : null}
          {membership?.canManageApplications ? (
            <OrganizationAnalyticsPanel organizationId={organization.id} />
          ) : null}
        </>
      ) : (
        <OrganizationSelection />
      )}
    </BackendShell>
  );
}
