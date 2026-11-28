import { OrganizationAnalyticsPanel } from "@/components/animals/organization-analytics-panel";
import { BackendShell } from "@/components/backend/backend-shell";
import { OrganizationSelection } from "@/components/backend/organization-selection";
import { OrganizationStatusBadge } from "@/components/ngo/organization-status-badge";
import { MenuLink, MenuList } from "@/components/ui";
import {
  getCurrentMembership,
  getCurrentOrganization,
  getCurrentUser,
} from "@/lib/backend/server";
import {
  ArrowLeftRight,
  ClipboardList,
  FileSignature,
  HandCoins,
  MessageCircle,
  Newspaper,
  PawPrint,
  Settings,
  ShieldCheck,
  Users,
} from "lucide-react";

export default async function Page() {
  await getCurrentUser();
  const organization = await getCurrentOrganization();
  const membership = await getCurrentMembership();
  const isVerified = organization?.verificationStatus === "verified";
  return (
    <BackendShell
      title={organization?.name ?? "Organizações"}
      titleAddon={
        organization ? (
          <OrganizationStatusBadge status={organization.verificationStatus} />
        ) : null
      }
      organization
    >
      {organization ? (
        <>
          <p>{organization.description}</p>
          <MenuList title="Adoções">
            <MenuLink href="/ngo/pets" icon={PawPrint}>
              Animais da ONG
            </MenuLink>
            <MenuLink href="/ngo/adoptions" icon={ClipboardList}>
              Pedidos de adoção
            </MenuLink>
            {membership?.canManageApplications ? (
              <>
                <MenuLink href="/ngo/surrenders" icon={ArrowLeftRight}>
                  Entregas e devoluções
                </MenuLink>
                <MenuLink href="/ngo/settings/agreement" icon={FileSignature}>
                  Modelos de termo
                </MenuLink>
              </>
            ) : null}
          </MenuList>
          <MenuList title="Comunicação">
            <MenuLink href="/ngo/messages" icon={MessageCircle}>
              Conversas
            </MenuLink>
            <MenuLink href="/ngo/posts" icon={Newspaper}>
              Publicações
            </MenuLink>
          </MenuList>
          <MenuList title="Organização">
            {membership?.canManageMembers ? (
              <>
                <MenuLink
                  href="/ngo/settings"
                  icon={isVerified ? Settings : ShieldCheck}
                >
                  {isVerified
                    ? "Editar ONG"
                    : "Editar ONG e enviar verificação"}
                </MenuLink>
                <MenuLink href="/ngo/donations" icon={HandCoins}>
                  Doações
                </MenuLink>
              </>
            ) : null}
            <MenuLink href="/ngo/team" icon={Users}>
              Equipe
            </MenuLink>
          </MenuList>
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
