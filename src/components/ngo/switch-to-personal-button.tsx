"use client";

import { FormError, MenuButton } from "@/components/ui";
import { apiMutations } from "@/lib/api/mutations";
import { useMutation } from "@tanstack/react-query";
import { UserRound } from "lucide-react";
import { useRouter } from "next/navigation";

/** Menu row that leaves NGO context and opens the personal profile. */
export function SwitchToPersonalButton() {
  const router = useRouter();
  const mutation = useMutation(apiMutations.switchToPersonal());
  return (
    <>
      <MenuButton
        icon={UserRound}
        disabled={mutation.isPending}
        aria-busy={mutation.isPending || undefined}
        aria-describedby="switch-to-personal-error"
        onClick={() =>
          mutation.mutate(undefined, {
            onSuccess: () => {
              router.push("/me");
              router.refresh();
            },
          })
        }
      >
        Trocar para o meu perfil
      </MenuButton>
      <FormError id="switch-to-personal-error" collapsible>
        {mutation.error?.message}
      </FormError>
    </>
  );
}
