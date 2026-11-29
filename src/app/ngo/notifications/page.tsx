import { BackendShell } from "@/components/backend/backend-shell";
import { OrganizationSelection } from "@/components/backend/organization-selection";
import { NotificationList } from "@/components/community/notification-list";
import { getCurrentOrganization, getCurrentUser } from "@/lib/backend/server";

export default async function Page() {
  await getCurrentUser();
  const organization = await getCurrentOrganization();
  return (
    <BackendShell title="Notificações" organization backHref="/ngo/dashboard">
      {organization ? (
        <NotificationList
          filter={{ audience: "organization", organizationId: organization.id }}
        />
      ) : (
        <OrganizationSelection />
      )}
    </BackendShell>
  );
}
