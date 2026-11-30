"use client";
import {
  ChoiceChips,
  DateInput,
  Input,
  StateCodeInput,
  Textarea,
} from "@/components/ui";
import type { SurrenderAnimalInput } from "@/lib/api/workflows";
import type { AnimalRequest } from "@/lib/backend/contracts";
import { z } from "zod";
import { SEX_LABELS, SIZE_LABELS, SPECIES_LABELS } from "./labels";

const speciesSchema = z.enum([
  "dog",
  "cat",
  "bird",
  "rabbit",
  "reptile",
  "small_mammal",
  "other",
]);
const sexSchema = z.enum(["female", "male", "unknown"]);
const sizeSchema = z.enum(["small", "medium", "large", "extra_large"]);
const chipOptions = <T extends string>(
  values: readonly T[],
  labels: Record<string, string>,
) => values.map((value) => ({ value, label: labels[value] ?? value }));
const SPECIES_OPTIONS = chipOptions(speciesSchema.options, SPECIES_LABELS);
const SEX_OPTIONS = chipOptions(sexSchema.options, SEX_LABELS);
const SIZE_OPTIONS = chipOptions(sizeSchema.options, SIZE_LABELS);

/** Form copy of the animal; porte stays empty until the person picks one. */
export type AnimalFieldsValue = Omit<SurrenderAnimalInput, "size"> & {
  size: SurrenderAnimalInput["size"] | "";
};

export const EMPTY_ANIMAL: AnimalFieldsValue = {
  name: "",
  species: "dog",
  sex: "unknown",
  size: "",
  description: "",
  breed: "",
  approximateBirthDate: "",
  healthNotes: "",
  behaviorNotes: "",
  location: { city: "", state: "", countryCode: "BR" },
};

/** Editable copy of a snapshot Go stored; extra attributes are preserved. */
export function animalFromSnapshot(snapshot: AnimalRequest): AnimalFieldsValue {
  const attributes = snapshot.attributes
    ? Object.fromEntries(
        Object.entries(snapshot.attributes).filter(
          ([, value]) => value !== undefined,
        ),
      )
    : undefined;
  return {
    name: snapshot.name,
    species: snapshot.species,
    sex: snapshot.sex,
    size: snapshot.size,
    description: snapshot.description,
    breed: snapshot.breed ?? "",
    approximateBirthDate: snapshot.approximateBirthDate ?? "",
    healthNotes: snapshot.healthNotes ?? "",
    behaviorNotes: snapshot.behaviorNotes ?? "",
    attributes,
    location: {
      city: snapshot.location.city,
      state: snapshot.location.state,
      countryCode: snapshot.location.countryCode,
    },
  };
}

/**
 * Drop empty optional text so Go's length and date checks only see values.
 * Returns null while the porte is still unchosen.
 */
export function cleanAnimal(
  animal: AnimalFieldsValue,
): SurrenderAnimalInput | null {
  const optional = (value: string | undefined) => value?.trim() || undefined;
  const size = animal.size;
  if (!size) return null;
  return {
    ...animal,
    size,
    name: animal.name.trim(),
    description: animal.description.trim(),
    breed: optional(animal.breed),
    approximateBirthDate: optional(animal.approximateBirthDate),
    healthNotes: optional(animal.healthNotes),
    behaviorNotes: optional(animal.behaviorNotes),
    location: {
      city: animal.location.city.trim(),
      state: animal.location.state.trim().toUpperCase(),
      countryCode: animal.location.countryCode.trim().toUpperCase(),
    },
  };
}

type AnimalFieldsProps = {
  idPrefix: string;
  value: AnimalFieldsValue;
  onChange: (value: AnimalFieldsValue) => void;
};

/** Animal snapshot fields of a surrender request, with Go's limits. */
export function AnimalFields({ idPrefix, value, onChange }: AnimalFieldsProps) {
  const today = new Date().toISOString().slice(0, 10);
  return (
    <fieldset className="flex flex-col gap-3">
      <legend className="mb-1 text-lg font-bold">Dados do animal</legend>
      <Input
        id={`${idPrefix}-name`}
        label="Nome"
        required
        maxLength={100}
        value={value.name}
        onChange={(event) => onChange({ ...value, name: event.target.value })}
      />
      <ChoiceChips
        id={`${idPrefix}-species`}
        label="Espécie"
        required
        value={value.species}
        options={SPECIES_OPTIONS}
        onValueChange={(species) => onChange({ ...value, species })}
      />
      <ChoiceChips
        id={`${idPrefix}-sex`}
        label="Sexo"
        required
        value={value.sex}
        options={SEX_OPTIONS}
        onValueChange={(sex) => onChange({ ...value, sex })}
      />
      <ChoiceChips
        id={`${idPrefix}-size`}
        label="Porte"
        required
        value={value.size}
        options={SIZE_OPTIONS}
        onValueChange={(size) => onChange({ ...value, size })}
      />
      <Input
        id={`${idPrefix}-breed`}
        label="Raça (opcional)"
        maxLength={100}
        value={value.breed ?? ""}
        onChange={(event) => onChange({ ...value, breed: event.target.value })}
      />
      <DateInput
        id={`${idPrefix}-birth`}
        label="Data aproximada de nascimento (opcional)"
        max={today}
        value={value.approximateBirthDate ?? ""}
        onValueChange={(nextValue) =>
          onChange({ ...value, approximateBirthDate: nextValue })
        }
      />
      <Textarea
        id={`${idPrefix}-description`}
        label="Descrição"
        required
        minLength={20}
        maxLength={5000}
        value={value.description}
        onChange={(event) =>
          onChange({ ...value, description: event.target.value })
        }
        hint="Mínimo de 20 caracteres."
      />
      <Textarea
        id={`${idPrefix}-health`}
        label="Saúde (opcional)"
        maxLength={3000}
        value={value.healthNotes ?? ""}
        onChange={(event) =>
          onChange({ ...value, healthNotes: event.target.value })
        }
      />
      <Textarea
        id={`${idPrefix}-behavior`}
        label="Comportamento (opcional)"
        maxLength={3000}
        value={value.behaviorNotes ?? ""}
        onChange={(event) =>
          onChange({ ...value, behaviorNotes: event.target.value })
        }
      />
      <div className="grid grid-cols-[1fr_5rem_5rem] gap-3">
        <Input
          id={`${idPrefix}-city`}
          label="Cidade"
          required
          maxLength={100}
          value={value.location.city}
          onChange={(event) =>
            onChange({
              ...value,
              location: { ...value.location, city: event.target.value },
            })
          }
        />
        <StateCodeInput
          id={`${idPrefix}-state`}
          required
          value={value.location.state}
          onValueChange={(state) =>
            onChange({ ...value, location: { ...value.location, state } })
          }
        />
        <Input
          id={`${idPrefix}-country`}
          label="País"
          required
          pattern="[A-Za-z]{2}"
          maxLength={2}
          value={value.location.countryCode}
          onChange={(event) =>
            onChange({
              ...value,
              location: { ...value.location, countryCode: event.target.value },
            })
          }
        />
      </div>
    </fieldset>
  );
}

/** Read-only summary of an animal snapshot. */
export function AnimalSummary({ animal }: { animal: AnimalRequest }) {
  return (
    <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-sm">
      <dt className="font-semibold">Nome</dt>
      <dd>{animal.name}</dd>
      <dt className="font-semibold">Espécie</dt>
      <dd>{SPECIES_LABELS[animal.species] ?? animal.species}</dd>
      <dt className="font-semibold">Sexo</dt>
      <dd>{SEX_LABELS[animal.sex] ?? animal.sex}</dd>
      <dt className="font-semibold">Porte</dt>
      <dd>{SIZE_LABELS[animal.size] ?? animal.size}</dd>
      {animal.breed ? (
        <>
          <dt className="font-semibold">Raça</dt>
          <dd>{animal.breed}</dd>
        </>
      ) : null}
      {animal.approximateBirthDate ? (
        <>
          <dt className="font-semibold">Nascimento</dt>
          <dd>
            {new Date(
              `${animal.approximateBirthDate}T12:00:00`,
            ).toLocaleDateString("pt-BR")}
          </dd>
        </>
      ) : null}
      <dt className="font-semibold">Local</dt>
      <dd>
        {animal.location.city}/{animal.location.state}
      </dd>
      <dt className="font-semibold">Descrição</dt>
      <dd className="whitespace-pre-wrap">{animal.description}</dd>
      {animal.healthNotes ? (
        <>
          <dt className="font-semibold">Saúde</dt>
          <dd className="whitespace-pre-wrap">{animal.healthNotes}</dd>
        </>
      ) : null}
      {animal.behaviorNotes ? (
        <>
          <dt className="font-semibold">Comportamento</dt>
          <dd className="whitespace-pre-wrap">{animal.behaviorNotes}</dd>
        </>
      ) : null}
    </dl>
  );
}
