import { PhotoAuthLayout } from "@/components/auth/photo-auth-layout";
import { redirectPage } from "@/lib/auth-redirect";
import type { Metadata } from "next";
import { RegisterFlow } from "./_components/register-flow";

export const metadata: Metadata = {
  title: "Criar conta – Petfinder",
};

export default async function RegisterPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string | string[] }>;
}) {
  const page = redirectPage((await searchParams).page);
  return (
    <PhotoAuthLayout registration>
      <RegisterFlow page={page} />
    </PhotoAuthLayout>
  );
}
