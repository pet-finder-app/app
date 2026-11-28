import { AnimalDetail } from "@/components/backend/animal-detail";
import { BackendShell } from "@/components/backend/backend-shell";
import { getCurrentOrganization, getCurrentUser } from "@/lib/backend/server";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Sobre o animal" };

export default async function Page({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const user = await getCurrentUser();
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
