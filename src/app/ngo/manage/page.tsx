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
  Building2,
  ClipboardList,
  FileSignature,
  HandCoins,
  MessageCircle,
  Newspaper,
  PawPrint,
  Settings,
  ShieldCheck,
  UserRound,
  Users,
} from "lucide-react";

/** Every NGO administration destination, opened from the tab bar's ONG tab. */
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
          <MenuList title="Conta">
            <MenuLink href="/ngo/organizations" icon={Building2}>
              Trocar de organização
            </MenuLink>
            <MenuLink href="/me" icon={UserRound}>
              Meu perfil
            </MenuLink>
          </MenuList>
        </>
      ) : (
        <OrganizationSelection />
      )}
    </BackendShell>
  );
}
