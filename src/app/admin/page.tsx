import { BackendShell } from "@/components/backend/backend-shell";
import { getCurrentUser, isPlatformAdmin } from "@/lib/backend/server";
import { notFound } from "next/navigation";
import { AdminHome } from "./_components/admin-home";

export default async function Page() {
  const user = await getCurrentUser();
  if (!isPlatformAdmin(user)) notFound();
  return (
    <BackendShell isAdmin title="Administração" backHref="/me">
      <AdminHome />
    </BackendShell>
  );
}
