import { BackendShell } from "@/components/backend/backend-shell";
import { OrganizationSelection } from "@/components/backend/organization-selection";
import { PermissionNotice } from "@/components/backend/permission-notice";
import { OrganizationSettingsMenu } from "@/components/ngo/organization-settings-menu";
import {
  getCurrentMembership,
  getCurrentOrganization,
  getCurrentUser,
} from "@/lib/backend/server";

export default async function Page() {
  const user = await getCurrentUser();
  const organization = await getCurrentOrganization();
  const membership = await getCurrentMembership();
  return (
    <BackendShell
      title="Configurações da ONG"
      organization
      backHref="/ngo/dashboard"
    >
      {!organization ? (
        <OrganizationSelection />
      ) : membership?.canManageMembers ? (
        <OrganizationSettingsMenu user={user} organization={organization} />
      ) : (
        <PermissionNotice action="editar os dados nem a verificação da ONG" />
      )}
    </BackendShell>
  );
}
