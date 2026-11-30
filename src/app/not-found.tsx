import { LinkButton, PageShell } from "@/components/ui";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Página não encontrada – Petfinder",
};

/** Unknown routes and records hidden by Go share one styled page. */
export default function NotFound() {
  return (
    <PageShell width="lg">
      <div className="m-auto flex max-w-lg flex-col items-center gap-4 py-16 text-center">
        <p className="text-5xl font-black text-accent-tertiary">404</p>
        <h1 className="text-xl font-bold">Página não encontrada</h1>
        <p className="text-neutral-600">
          O endereço pode estar errado ou o conteúdo não está mais disponível.
        </p>
        <LinkButton href="/">Voltar para o início</LinkButton>
      </div>
    </PageShell>
  );
}
