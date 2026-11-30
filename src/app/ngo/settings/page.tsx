import { BackendShell } from "@/components/backend/backend-shell";
import { OrganizationSelection } from "@/components/backend/organization-selection";
import { PermissionNotice } from "@/components/backend/permission-notice";
import { OrganizationSettingsMenu } from "@/components/ngo/organization-settings-menu";
import {
  getCurrentMembership,
  getCurrentOrganization,
  getCurrentUser,
} from "@/lib/backend/server";

export default async function Page({
  searchParams,
}: PageProps<"/ngo/settings">) {
  const { sheet } = await searchParams;
  const user = await getCurrentUser();
  const organization = await getCurrentOrganization();
  const membership = await getCurrentMembership();
  return (
    <BackendShell
      title="Configurações da ONG"
      organization
      backHref="/ngo/manage"
    >
      {!organization ? (
        <OrganizationSelection />
      ) : membership?.canManageMembers ? (
        <OrganizationSettingsMenu
          user={user}
          organization={organization}
          initialSheet={sheet === "verification" ? "verification" : null}
        />
      ) : (
        <PermissionNotice action="editar os dados nem a verificação da ONG" />
      )}
    </BackendShell>
  );
}
