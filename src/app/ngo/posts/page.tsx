import { BackendShell } from "@/components/backend/backend-shell";
import { OrganizationSelection } from "@/components/backend/organization-selection";
import { PostList } from "@/components/community/post-list";
import { iconSize, LinkButton } from "@/components/ui";
import {
  getCurrentMembership,
  getCurrentOrganization,
  getCurrentUser,
} from "@/lib/backend/server";
import { Plus } from "lucide-react";

export default async function Page() {
  await getCurrentUser();
  const organization = await getCurrentOrganization();
  const membership = await getCurrentMembership();
  if (!organization)
    return (
      <BackendShell title="Publicações" organization backHref="/ngo/dashboard">
        <OrganizationSelection />
      </BackendShell>
    );
  const isVerified = organization.verificationStatus === "verified";
  const canPublish = Boolean(membership?.canPublishAnimals);
  const createButton = (
    <LinkButton href="/ngo/posts/new">
      <Plus className={iconSize.md} aria-hidden="true" />
      Nova publicação
    </LinkButton>
  );
  return (
    <BackendShell title="Publicações" organization backHref="/ngo/dashboard">
      {!isVerified ? (
        <p role="note">
          Somente ONGs verificadas publicam e exibem publicações. Conclua a
          verificação nas configurações da ONG.
        </p>
      ) : (
        <>
          {canPublish ? null : (
            <p role="note">
              Sua função nesta ONG não permite publicar. Peça a um coordenador
              da equipe.
            </p>
          )}
          <PostList
            source={{ kind: "organization", organizationId: organization.id }}
            emptyMessage="A ONG ainda não publicou nada."
            isManaging
            hasOrganizationLink={false}
            header={
              <>
                {canPublish ? createButton : null}
                <LinkButton
                  href={`/organizations/${encodeURIComponent(organization.id)}`}
                  variant="outline"
                >
                  Ver perfil público
                </LinkButton>
              </>
            }
            emptyAction={canPublish ? createButton : undefined}
          />
        </>
      )}
    </BackendShell>
  );
}
