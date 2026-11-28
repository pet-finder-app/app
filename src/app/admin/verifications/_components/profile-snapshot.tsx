import { mediaHref } from "@/components/backend/labels";
import {
  isOrganizationType,
  ORGANIZATION_TYPE_LABELS,
} from "@/lib/api/account";
import {
  maskPersonalTaxId,
  maskPhone,
  maskPostalCode,
} from "@/lib/br-documents";
import Image from "next/image";
import type { ReactNode } from "react";

type ProfileSnapshotProps = {
  /** Go's profile snapshot, stored as free-form JSON at submission time. */
  profile: unknown;
};

/** Portuguese labels for the snake_case keys of Go's profile snapshots. */
const FIELD_LABELS: Record<string, string> = {
  address: "Endereço",
  adoption_policy: "Política de adoção",
  allow_organization_contact: "Aceita contato de ONGs",
  avatar_url: "Foto de perfil",
  biography: "Biografia",
  birth_date: "Data de nascimento",
  capacity: "Capacidade",
  cnpj: "CNPJ",
  complement: "Complemento",
  consent_document_review: "Autoriza análise de documentos",
  consent_public_contact: "Autoriza contato público",
  cpf: "CPF",
  description: "Descrição",
  display_name: "Nome",
  documents: "Documentos",
  email: "E-mail",
  gallery: "Galeria",
  housing: "Moradia",
  legal_name: "Razão social",
  logo_url: "Logotipo",
  name: "Nome",
  neighborhood: "Bairro",
  number: "Número",
  occupation: "Ocupação",
  phone: "Telefone",
  pix_key: "Chave PIX",
  postal_code: "CEP",
  preferences: "Preferências",
  private_profile: "Dados privados",
  public_profile: "Perfil público",
  registration_number: "Número de registro",
  representative_cpf: "CPF do representante",
  representative_email: "E-mail do representante",
  representative_name: "Nome do representante",
  representative_phone: "Telefone do representante",
  service_areas: "Áreas de atuação",
  social_links: "Redes sociais",
  street: "Rua",
  type: "Tipo de organização",
  website: "Site",
};

const IMAGE_FIELDS = new Set(["avatar_url", "logo_url", "gallery"]);
/** Portrait fields shown beside the other data instead of as a row. */
const PORTRAIT_FIELDS = ["avatar_url", "logo_url"] as const;
const DOCUMENT_FIELDS = new Set(["documents"]);
const CPF_FIELDS = new Set(["cpf", "representative_cpf"]);
const PHONE_FIELDS = new Set(["phone", "representative_phone"]);
const DATE_FIELDS = new Set(["birth_date"]);

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/** True when a snapshot value carries nothing worth showing. */
export function isEmptySnapshot(value: unknown): boolean {
  if (value === null || value === undefined) return true;
  if (typeof value === "string") return value.trim() === "";
  if (Array.isArray(value)) return value.every(isEmptySnapshot);
  if (isRecord(value)) return Object.values(value).every(isEmptySnapshot);
  return false;
}

function fieldLabel(key: string): string {
  const label = FIELD_LABELS[key];
  if (label) return label;
  const words = key.replaceAll("_", " ");
  return words.charAt(0).toUpperCase() + words.slice(1);
}

/** Formats date-only values without a time-zone shift. */
function formatDateOnly(value: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(value);
  return match ? `${match[3]}/${match[2]}/${match[1]}` : value;
}

function formatAddress(address: Record<string, unknown>): string | null {
  const text = (key: string) => {
    const value = address[key];
    return typeof value === "string" && value.trim() ? value.trim() : null;
  };
  const street = [text("street"), text("number")].filter(Boolean).join(", ");
  const postalCode = text("postal_code");
  const parts = [
    street,
    text("complement"),
    text("neighborhood"),
    postalCode ? `CEP ${maskPostalCode(postalCode)}` : null,
  ].filter((part): part is string => Boolean(part));
  return parts.length > 0 ? parts.join(" · ") : null;
}

function isUrl(value: string): boolean {
  return /^https?:\/\//i.test(value);
}

function SnapshotImage({ url, label }: { url: string; label: string }) {
  return (
    <a
      href={mediaHref(url)}
      target="_blank"
      rel="noreferrer"
      className="relative block size-16 overflow-hidden rounded-xl border border-border-light"
    >
      <Image
        src={mediaHref(url)}
        alt={label}
        fill
        unoptimized
        sizes="64px"
        className="object-cover"
      />
    </a>
  );
}

function renderText(key: string, value: string): ReactNode {
  if (CPF_FIELDS.has(key)) return maskPersonalTaxId(value);
  if (PHONE_FIELDS.has(key)) return maskPhone(value);
  if (key === "postal_code") return maskPostalCode(value);
  if (DATE_FIELDS.has(key)) return formatDateOnly(value);
  if (key === "type" && isOrganizationType(value)) {
    return ORGANIZATION_TYPE_LABELS[value];
  }
  if (IMAGE_FIELDS.has(key) && isUrl(value)) {
    return <SnapshotImage url={value} label={fieldLabel(key)} />;
  }
  if (isUrl(value)) {
    return (
      <a
        href={DOCUMENT_FIELDS.has(key) ? mediaHref(value) : value}
        target="_blank"
        rel="noreferrer"
        className="break-all underline"
      >
        {value}
      </a>
    );
  }
  return <span className="whitespace-pre-wrap">{value}</span>;
}

function renderValue(key: string, value: unknown): ReactNode {
  if (typeof value === "string") return renderText(key, value);
  if (typeof value === "boolean") return value ? "Sim" : "Não";
  if (typeof value === "number") return value.toLocaleString("pt-BR");
  if (Array.isArray(value)) {
    const items = value.filter((item) => !isEmptySnapshot(item));
    if (IMAGE_FIELDS.has(key)) {
      return (
        <div className="flex flex-wrap gap-2">
          {items.map((item, index) =>
            typeof item === "string" ? (
              <SnapshotImage
                key={item}
                url={item}
                label={`${fieldLabel(key)} ${index + 1}`}
              />
            ) : null,
          )}
        </div>
      );
    }
    if (DOCUMENT_FIELDS.has(key)) {
      return (
        <ul className="flex flex-col gap-1">
          {items.map((item, index) =>
            typeof item === "string" ? (
              <li key={item}>
                <a
                  href={mediaHref(item)}
                  target="_blank"
                  rel="noreferrer"
                  className="underline"
                >
                  Documento {index + 1}
                </a>
              </li>
            ) : null,
          )}
        </ul>
      );
    }
    return (
      <ul className="flex flex-col gap-1">
        {items.map((item, index) => (
          <li key={index}>{renderValue(key, item)}</li>
        ))}
      </ul>
    );
  }
  if (isRecord(value)) {
    if (key === "address") {
      const address = formatAddress(value);
      if (address) return address;
    }
    return (
      <div className="mt-1 rounded-xl border border-border-light p-3">
        <SnapshotFields record={value} />
      </div>
    );
  }
  return null;
}

function SnapshotFields({ record }: { record: Record<string, unknown> }) {
  const entries = Object.entries(record).filter(
    ([, value]) => !isEmptySnapshot(value),
  );
  return (
    <dl className="flex flex-col gap-3">
      {entries.map(([key, value]) => (
        <div key={key} className="flex flex-col gap-0.5">
          <dt className="text-xs font-medium text-neutral-600">
            {fieldLabel(key)}
          </dt>
          <dd className="text-sm font-medium break-words">
            {renderValue(key, value)}
          </dd>
        </div>
      ))}
    </dl>
  );
}

function findPortraitKey(
  profile: Record<string, unknown>,
): (typeof PORTRAIT_FIELDS)[number] | undefined {
  return PORTRAIT_FIELDS.find((key) => {
    const value = profile[key];
    return typeof value === "string" && isUrl(value);
  });
}

/** Avatar or logo URL stored in a verification snapshot, if any. */
export function snapshotPortrait(profile: unknown): string | null {
  if (!isRecord(profile)) return null;
  const key = findPortraitKey(profile);
  const value = key ? profile[key] : undefined;
  if (typeof value === "string") return value;
  // Organization snapshots nest the logo inside their public profile.
  return snapshotPortrait(profile["public_profile"]);
}

/** Readable view of the profile data Go stored with a verification request. */
export function ProfileSnapshot({ profile }: ProfileSnapshotProps) {
  if (isEmptySnapshot(profile)) return null;
  if (!isRecord(profile)) {
    return <p className="text-sm font-medium">{renderValue("", profile)}</p>;
  }
  const portraitKey = findPortraitKey(profile);
  const portrait = portraitKey ? profile[portraitKey] : undefined;
  const fields = Object.fromEntries(
    Object.entries(profile).filter(([key]) => key !== portraitKey),
  );
  return (
    <div className="flex items-start gap-4">
      {portraitKey && typeof portrait === "string" ? (
        <a
          href={mediaHref(portrait)}
          target="_blank"
          rel="noreferrer"
          className="relative block size-20 shrink-0 overflow-hidden rounded-full outline-2 outline-offset-2 outline-accent-tertiary"
        >
          <Image
            src={mediaHref(portrait)}
            alt={fieldLabel(portraitKey)}
            fill
            unoptimized
            sizes="80px"
            className="object-cover"
          />
        </a>
      ) : null}
      <div className="min-w-0 flex-1">
        <SnapshotFields record={fields} />
      </div>
    </div>
  );
}
