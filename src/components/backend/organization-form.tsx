"use client";
import { VerificationLossDialog } from "@/components/ngo/verification-loss-dialog";
import {
  Button,
  FormError,
  Input,
  StateCodeInput,
  Textarea,
} from "@/components/ui";
import { isSameValue } from "@/lib/api/account";
import { apiMutations } from "@/lib/api/mutations";
import type {
  OrganizationResponse,
  UserResponse,
} from "@/lib/backend/contracts";
import { maskPhone } from "@/lib/br-documents";
import { useMutation } from "@tanstack/react-query";
import { Save } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";

export function OrganizationForm({
  organization,
  user,
}: {
  organization?: OrganizationResponse;
  user: UserResponse;
}) {
  const router = useRouter();
  const create = useMutation(apiMutations.createOrganization());
  const update = useMutation(apiMutations.updateOrganization());
  const select = useMutation(apiMutations.selectOrganization());
  const [createdId, setCreatedId] = useState<string | null>(null);
  const [savedDraft, setSavedDraft] = useState(() => ({
    name: organization?.name ?? "",
    legalName: organization?.legalName ?? "",
    registrationNumber: organization?.registrationNumber ?? "",
    description: organization?.description ?? "",
    email: organization?.officialChannels.email ?? user.email,
    phone: maskPhone(organization?.officialChannels.phone ?? ""),
    website: organization?.officialChannels.website ?? "",
    city: organization?.location?.city ?? user.location?.city ?? "",
    state: organization?.location?.state ?? user.location?.state ?? "",
  }));
  const [draft, setDraft] = useState(savedDraft);
  const isChanged = !isSameValue(draft, savedDraft);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [isConfirmingRename, setIsConfirmingRename] = useState(false);
  const isPending = create.isPending || update.isPending || select.isPending;
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isPending) return;
    setError(null);
    setSaved(false);
    // Go sends a verified organization back to review when its name changes.
    if (
      organization?.verificationStatus === "verified" &&
      draft.name.trim() !== organization.name
    ) {
      setIsConfirmingRename(true);
      return;
    }
    void save();
  }
  async function save() {
    try {
      if (!organization && createdId) {
        await select.mutateAsync(createdId);
        router.push("/ngo/dashboard");
        router.refresh();
        return;
      }
      const input = {
        name: draft.name,
        legalName: draft.legalName,
        registrationNumber: draft.registrationNumber,
        description: draft.description,
        officialChannels: {
          email: draft.email,
          phone: draft.phone || undefined,
          website: draft.website || undefined,
        },
        location: {
          city: draft.city,
          state: draft.state,
          countryCode: organization?.location?.countryCode ?? "BR",
        },
      };
      if (organization) {
        await update.mutateAsync({ id: organization.id, changes: input });
        setIsConfirmingRename(false);
        setSavedDraft(draft);
        setSaved(true);
        router.refresh();
      } else {
        const created = await create.mutateAsync(input);
        setCreatedId(created.id);
        await select.mutateAsync(created.id);
        router.push("/ngo/dashboard");
        router.refresh();
      }
    } catch (error: unknown) {
      setIsConfirmingRename(false);
      setError(
        error instanceof Error
          ? error.message
          : "Não foi possível salvar a ONG.",
      );
    }
  }
  return (
    <form onSubmit={submit} className="flex flex-col gap-4">
      <Input
        id="ngo-name"
        label="Nome da ONG"
        placeholder="Ex.: Amigos dos Bichos"
        minLength={2}
        maxLength={120}
        required
        value={draft.name}
        onChange={(event) => setDraft({ ...draft, name: event.target.value })}
      />
      {!organization ? (
        <>
          <Input
            id="ngo-legal-name"
            label="Razão social"
            placeholder="Ex.: Associação Amigos dos Bichos"
            required
            minLength={2}
            maxLength={180}
            value={draft.legalName}
            onChange={(event) =>
              setDraft({ ...draft, legalName: event.target.value })
            }
          />
          <Input
            id="ngo-registration-number"
            label="Número de registro / CNPJ"
            placeholder="00.000.000/0000-00"
            required
            minLength={8}
            maxLength={32}
            value={draft.registrationNumber}
            onChange={(event) =>
              setDraft({ ...draft, registrationNumber: event.target.value })
            }
          />
        </>
      ) : null}
      <Textarea
        id="ngo-description"
        label="Descrição"
        placeholder="Conte a história e o trabalho da ONG"
        required
        minLength={20}
        maxLength={2000}
        value={draft.description}
        onChange={(event) =>
          setDraft({ ...draft, description: event.target.value })
        }
      />
      <Input
        id="ngo-email"
        label="E-mail oficial"
        placeholder="contato@exemplo.org"
        type="email"
        required
        value={draft.email}
        onChange={(event) => setDraft({ ...draft, email: event.target.value })}
      />
      <Input
        id="ngo-phone"
        label="Telefone oficial"
        type="tel"
        inputMode="tel"
        autoComplete="tel-national"
        placeholder="(00) 00000-0000"
        maxLength={15}
        value={draft.phone}
        onChange={(event) =>
          setDraft({ ...draft, phone: maskPhone(event.target.value) })
        }
      />
      <Input
        id="ngo-website"
        label="Site oficial"
        placeholder="https://www.exemplo.org"
        type="url"
        value={draft.website}
        onChange={(event) =>
          setDraft({ ...draft, website: event.target.value })
        }
      />
      <Input
        id="ngo-city"
        label="Cidade"
        placeholder="Ex.: Recife"
        required
        maxLength={100}
        value={draft.city}
        onChange={(event) => setDraft({ ...draft, city: event.target.value })}
      />
      <StateCodeInput
        id="ngo-state"
        required
        value={draft.state}
        onValueChange={(state) => setDraft({ ...draft, state })}
      />
      <FormError id="ngo-form-error">{error}</FormError>
      {saved ? <p role="status">Alterações salvas.</p> : null}
      {!organization ? (
        <p>
          O cadastro será analisado antes da liberação para publicar animais.
        </p>
      ) : null}
      <Button
        type="submit"
        size={organization ? "lg" : undefined}
        icon={organization ? Save : undefined}
        loading={isPending}
        disabled={Boolean(organization) && !isChanged}
      >
        {organization
          ? "Salvar alterações"
          : createdId
            ? "Abrir ONG cadastrada"
            : "Cadastrar ONG"}
      </Button>
      {isConfirmingRename ? (
        <VerificationLossDialog
          change="o nome da ONG"
          isBusy={update.isPending}
          onConfirm={() => void save()}
          onClose={() => setIsConfirmingRename(false)}
        />
      ) : null}
    </form>
  );
}
