import { parseAnimalAttributes } from "@/lib/api/animals";
import type { Animal } from "@/lib/backend/contracts";
import {
  Cake,
  Dna,
  HeartHandshake,
  MoveVertical,
  PawPrint,
  Ruler,
  Scissors,
  Smile,
  Stethoscope,
  Syringe,
  VenusAndMars,
  Weight,
  Zap,
  type LucideIcon,
} from "lucide-react";
import { ENERGY_LABELS, SIZE_LABELS, speciesLabel } from "./animal-labels";

const numberFormat = new Intl.NumberFormat("pt-BR", {
  maximumFractionDigits: 1,
});
const dateFormat = new Intl.DateTimeFormat("pt-BR", { timeZone: "UTC" });

const SEX_LABELS: Record<string, string> = {
  male: "Macho",
  female: "Fêmea",
};

const yesNo = (value: boolean | null | undefined, yes: string, no: string) =>
  value === true ? yes : value === false ? no : "Não informado";

function ageLabel(animal: Animal): string | null {
  if (animal.birthDate)
    return `Nasceu em ${dateFormat.format(new Date(animal.birthDate))}`;
  const months = animal.approximateAgeMonths;
  if (months === null || months < 0) return null;
  if (months < 12)
    return months === 1 ? "Cerca de 1 mês" : `Cerca de ${months} meses`;
  const years = Math.floor(months / 12);
  return years === 1 ? "Cerca de 1 ano" : `Cerca de ${years} anos`;
}

type AttributeRow = {
  icon: LucideIcon;
  label: string;
  value: string;
  /** Long values span the full grid width. */
  isWide?: boolean;
};

type AnimalAttributesListProps = { animal: Animal };

/** Public description of the structured attributes Go stores for an animal, as icon tiles. */
export function AnimalAttributesList({ animal }: AnimalAttributesListProps) {
  const attributes = parseAnimalAttributes(animal.attributes);
  const age = ageLabel(animal);
  const rows: AttributeRow[] = [
    { icon: PawPrint, label: "Espécie", value: speciesLabel(animal.species) },
    {
      icon: VenusAndMars,
      label: "Sexo",
      value: SEX_LABELS[animal.sex] ?? "Não informado",
    },
    {
      icon: Ruler,
      label: "Porte",
      value: SIZE_LABELS[animal.size] ?? "Não informado",
    },
    ...(age ? [{ icon: Cake, label: "Idade", value: age }] : []),
    {
      icon: Syringe,
      label: "Vacinação",
      value: yesNo(
        attributes?.vaccinated ?? animal.vaccinated,
        "Vacinado",
        "Não vacinado",
      ),
    },
    {
      icon: Scissors,
      label: "Castração",
      value: yesNo(
        attributes?.neutered ?? animal.neutered,
        "Castrado",
        "Não castrado",
      ),
    },
  ];
  if (animal.breed)
    rows.push({ icon: Dna, label: "Raça", value: animal.breed });
  if (attributes?.heightCm)
    rows.push({
      icon: MoveVertical,
      label: "Altura",
      value: `${numberFormat.format(attributes.heightCm)} cm`,
    });
  if (attributes?.weightKg)
    rows.push({
      icon: Weight,
      label: "Peso",
      value: `${numberFormat.format(attributes.weightKg)} kg`,
    });
  if (attributes?.energyLevel)
    rows.push({
      icon: Zap,
      label: "Energia",
      value: ENERGY_LABELS[attributes.energyLevel],
    });
  if (attributes?.specialNeeds ?? animal.specialNeeds)
    rows.push({
      icon: HeartHandshake,
      label: "Necessidades especiais",
      value: "Sim",
    });
  if (attributes?.temperament?.length)
    rows.push({
      icon: Smile,
      label: "Temperamento",
      value: attributes.temperament.join(", "),
      isWide: true,
    });
  if (attributes?.medicalConditions?.length)
    rows.push({
      icon: Stethoscope,
      label: "Condições médicas",
      value: attributes.medicalConditions.join(", "),
      isWide: true,
    });
  return (
    <dl className="grid grid-cols-2 gap-2">
      {rows.map(({ icon: Icon, label, value, isWide }) => (
        <div
          key={label}
          className={
            isWide
              ? "col-span-2 flex items-start gap-3 rounded-2xl bg-secondary p-3"
              : "flex items-start gap-3 rounded-2xl bg-secondary p-3"
          }
        >
          <Icon
            className="mt-0.5 size-5 shrink-0 text-accent-tertiary"
            aria-hidden="true"
          />
          <div className="min-w-0">
            <dt className="text-xs text-neutral-600">{label}</dt>
            <dd className="text-sm font-semibold break-words text-neutral-900">
              {value}
            </dd>
          </div>
        </div>
      ))}
    </dl>
  );
}
