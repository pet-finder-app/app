import { AnimalDetail } from "@/components/backend/animal-detail";
import { BackendShell } from "@/components/backend/backend-shell";
import { LinkButton } from "@/components/ui";
import { authUrl } from "@/lib/auth-redirect";
import { getCurrentOrganization, getOptionalUser } from "@/lib/backend/server";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Sobre o animal" };

/** Public: visitors read the animal; adopting or favoriting leads to login. */
export default async function Page({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const user = await getOptionalUser();
  if (!user)
    return (
      <BackendShell hasNavigation={false}>
        <div className="flex items-center justify-between gap-3 rounded-2xl bg-secondary p-3 text-sm">
          <span>Conheça os animais das ONGs verificadas do Petfinder.</span>
          <LinkButton
            href={authUrl("/login", `/pets/${encodeURIComponent(id)}`)}
            size="sm"
            variant="outline"
          >
            Entrar
          </LinkButton>
        </div>
        <AnimalDetail id={id} userId={null} />
      </BackendShell>
    );
  const organization = await getCurrentOrganization();
  return (
    <BackendShell organization={Boolean(organization)}>
      <AnimalDetail
        id={id}
        userId={user.id}
        organizationId={organization?.id}
      />
    </BackendShell>
  );
}
