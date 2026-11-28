"use client";
import { PawIcon } from "@/components/brand/paw-icon";
import { profileIdentity } from "@/components/community/organization-identity";
import { OrganizationStatusBadge } from "@/components/ngo/organization-status-badge";
import { Button, FormError, cn, pressSoft, shadowSoft } from "@/components/ui";
import { queryKeys } from "@/lib/api/keys";
import { apiMutations } from "@/lib/api/mutations";
import { nextPageParam } from "@/lib/api/pagination";
import { myOrganizationsOptions } from "@/lib/api/queries";
import type { OrganizationResponse } from "@/lib/backend/contracts";
import {
  useInfiniteQuery,
  useMutation,
  useQueryClient,
} from "@tanstack/react-query";
import { Check, Plus, X } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { QueryStatus } from "./query-status";

export function OrganizationSelection() {
  const router = useRouter();
  const client = useQueryClient();
  const query = useInfiniteQuery({
    queryKey: queryKeys.organizationSelection,
    initialPageParam: 1,
    queryFn: ({ pageParam }) =>
      client.fetchQuery(myOrganizationsOptions(pageParam)),
    getNextPageParam: nextPageParam,
  });
  const mutation = useMutation(apiMutations.selectOrganization());
  const response = useMutation(apiMutations.respondToInvitation());
  const [error, setError] = useState<string | null>(null);
  const memberships = query.data?.pages.flatMap((page) => page.items) ?? [];
  const invitations = memberships.filter(
    (item) => item.membershipStatus === "invited",
  );
  const active = memberships.filter(
    (item) => item.membershipStatus === "active",
  );
  async function select(id: string) {
    setError(null);
    try {
      await mutation.mutateAsync(id);
      router.push("/ngo/dashboard");
      router.refresh();
    } catch (error: unknown) {
      setError(
        error instanceof Error
          ? error.message
          : "Não foi possível abrir a ONG.",
      );
    }
  }
  return (
    <>
      <p>
        Selecione a ONG que você representa. O acesso será confirmado antes de
        abrir a administração.
      </p>
      <QueryStatus query={query} />
      {query.data && memberships.length === 0 ? (
        <p className="text-sm text-neutral-600">
          Você ainda não tem vínculos com organizações.
        </p>
      ) : null}
      <FormError id="organization-selection-error">
        {error ?? response.error?.message}
      </FormError>
      {invitations.map(({ organization }) => (
        <div
          key={organization.id}
          className="flex flex-col gap-3 rounded-2xl border border-border-light p-3"
        >
          <div className="flex items-center gap-3">
            <OrganizationAvatar organization={organization} size="sm" />
            <p className="min-w-0 text-sm">
              <span className="font-bold">{organization.name}</span> convidou
              você para a equipe. O convite só dá acesso depois de aceito.
            </p>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <Button
              icon={Check}
              loading={response.isPending}
              onClick={() =>
                response.mutate({
                  organizationId: organization.id,
                  decision: "accepted",
                })
              }
            >
              Aceitar
            </Button>
            <Button
              variant="outline"
              icon={X}
              disabled={response.isPending}
              onClick={() =>
                response.mutate({
                  organizationId: organization.id,
                  decision: "declined",
                })
              }
            >
              Recusar
            </Button>
          </div>
        </div>
      ))}
      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {active.map(({ organization }) => (
          <li key={organization.id}>
            <button
              type="button"
              disabled={mutation.isPending}
              aria-busy={
                mutation.isPending && mutation.variables === organization.id
                  ? true
                  : undefined
              }
              onClick={() => void select(organization.id)}
              className={cn(
                "flex size-full flex-col items-center gap-2 rounded-2xl border border-border-light bg-white px-3 py-4 text-center hover:bg-primary-faint focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-tertiary disabled:opacity-60",
                shadowSoft.sm,
                pressSoft.md,
              )}
            >
              <OrganizationAvatar organization={organization} size="lg" />
              <span className="line-clamp-2 text-sm font-bold break-words">
                {organization.name}
              </span>
              <OrganizationStatusBadge
                status={organization.verificationStatus}
              />
            </button>
          </li>
        ))}
        <li>
          <Link
            href="/ngo/register"
            className={cn(
              "flex size-full min-h-36 flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-stone-300 bg-neutral-50 px-3 py-4 text-center text-sm font-semibold text-neutral-900 hover:bg-primary-faint focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-tertiary",
              pressSoft.md,
            )}
          >
            <span className="flex size-16 items-center justify-center rounded-full bg-white">
              <Plus className="size-6" aria-hidden="true" />
            </span>
            Cadastrar uma ONG
          </Link>
        </li>
      </ul>
      {query.hasNextPage ? (
        <Button
          onClick={() => void query.fetchNextPage()}
          loading={query.isFetchingNextPage}
        >
          Carregar mais organizações
        </Button>
      ) : null}
    </>
  );
}

type OrganizationAvatarProps = {
  organization: OrganizationResponse;
  size: "sm" | "lg";
};

function OrganizationAvatar({ organization, size }: OrganizationAvatarProps) {
  const { logoUrl } = profileIdentity(organization);
  return (
    <span
      className={cn(
        "relative flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-secondary",
        size === "lg" ? "size-16" : "size-10",
      )}
    >
      {logoUrl ? (
        <Image
          src={logoUrl}
          alt=""
          fill
          sizes={size === "lg" ? "64px" : "40px"}
          className="object-cover"
        />
      ) : (
        <PawIcon className={size === "lg" ? "size-7" : "size-5"} />
      )}
    </span>
  );
}
