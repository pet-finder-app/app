"use client";
import {
  Button,
  ChoiceChips,
  FormError,
  Textarea,
  type ButtonVariant,
} from "@/components/ui";
import { Gavel, Send, type LucideIcon } from "lucide-react";
import { useState, type FormEvent } from "react";

export type DecisionOption<T extends string> = {
  value: T;
  /** Chip label, e.g. "Aprovar". */
  label: string;
  /** Submit button label once chosen, e.g. "Aprovar pedido". */
  confirmLabel: string;
  /** What happens next, shown under the choices. */
  description: string;
  icon: LucideIcon;
  variant: ButtonVariant;
};

type DecisionFormProps<T extends string> = {
  id: string;
  title: string;
  options: DecisionOption<T>[];
  reasonLabel: string;
  /** Who reads the reply, e.g. "o adotante". */
  reader: string;
  minLength?: number;
  maxLength: number;
  isPending: boolean;
  error?: string;
  /** Resolves once Go accepted the decision; the form then clears. */
  onDecide: (decision: T, reason: string) => Promise<unknown>;
};

/**
 * Choose a decision, write the reply, then confirm. Nothing is sent by a
 * single tap, and missing choices or text are explained instead of leaving
 * the buttons disabled.
 */
export function DecisionForm<T extends string>({
  id,
  title,
  options,
  reasonLabel,
  reader,
  minLength = 5,
  maxLength,
  isPending,
  error,
  onDecide,
}: DecisionFormProps<T>) {
  const [decision, setDecision] = useState<T | "">("");
  const [reason, setReason] = useState("");
  const selected = options.find((option) => option.value === decision);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isPending || !decision) return;
    try {
      await onDecide(decision, reason.trim());
      setDecision("");
      setReason("");
    } catch {
      // Shown through `error`.
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="flex flex-col gap-4 border-t border-border-light pt-4"
    >
      <h2 className="flex items-center gap-2 text-lg font-bold">
        <Gavel className="size-5 text-accent-tertiary" aria-hidden="true" />
        {title}
      </h2>
      <ChoiceChips
        id={`${id}-choice`}
        label="Decisão"
        required
        value={decision}
        options={options}
        onValueChange={setDecision}
        hint={selected?.description}
      />
      <Textarea
        id={`${id}-reason`}
        label={reasonLabel}
        hint={`Obrigatória para qualquer decisão, com pelo menos ${minLength} caracteres. ${reader[0].toUpperCase()}${reader.slice(1)} lê esta resposta.`}
        required
        minLength={minLength}
        maxLength={maxLength}
        value={reason}
        onChange={(event) => setReason(event.target.value)}
        errorId={`${id}-error`}
      />
      <FormError id={`${id}-error`}>{error}</FormError>
      <Button
        type="submit"
        size="lg"
        variant={selected?.variant ?? "dark"}
        icon={selected?.icon ?? Send}
        loading={isPending}
      >
        {selected?.confirmLabel ?? "Enviar decisão"}
      </Button>
    </form>
  );
}
