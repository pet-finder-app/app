"use client";

import type { LucideIcon } from "lucide-react";
import { cn } from "./cn";
import { fieldHintClass, fieldLabelClass, type FieldTone } from "./field";
import { useValidationMessage } from "./validation";
import { FieldValidationMessage } from "./validation-scope";

export type ChoiceChipOption<T extends string> = { value: T; label: string };

export type ChoiceChipsProps<T extends string> = {
  /** Radio group name and id prefix. */
  id: string;
  label: string;
  labelIcon?: LucideIcon;
  hint?: string;
  options: ChoiceChipOption<T>[];
  /** "" while nothing is chosen. */
  value: T | "";
  onValueChange: (value: T) => void;
  required?: boolean;
  disabled?: boolean;
  invalid?: boolean;
  errorId?: string;
  tone?: FieldTone;
  className?: string;
};

/**
 * Single choice shown as wrapping chips: native radios, so keyboard arrows,
 * `required` and form validation work. Prefer it to `Select` for short lists.
 */
export function ChoiceChips<T extends string>({
  id,
  label,
  labelIcon: LabelIcon,
  hint,
  options,
  value,
  onValueChange,
  required,
  disabled,
  invalid,
  errorId,
  tone = "light",
  className,
}: ChoiceChipsProps<T>) {
  const { ref, message, messageId } =
    useValidationMessage<HTMLFieldSetElement>(id);
  const hintId = hint ? `${id}-hint` : undefined;
  const describedBy =
    [hintId, messageId, invalid ? errorId : undefined]
      .filter(Boolean)
      .join(" ") || undefined;
  return (
    <fieldset
      ref={ref}
      id={id}
      aria-describedby={describedBy}
      aria-invalid={invalid || undefined}
      disabled={disabled}
      className={cn("flex min-w-0 flex-col gap-1.5", className)}
    >
      <legend className={cn("mb-1.5", fieldLabelClass[tone])}>
        {LabelIcon ? (
          <LabelIcon
            className="mr-1.5 inline size-4 align-text-bottom"
            aria-hidden="true"
          />
        ) : null}
        {label}
      </legend>
      <div className="flex flex-wrap gap-2">
        {options.map((option) => {
          const optionId = `${id}-${option.value || "none"}`;
          return (
            <div key={option.value} className="relative inline-flex">
              <input
                id={optionId}
                type="radio"
                name={id}
                value={option.value}
                checked={value === option.value}
                required={required}
                onChange={() => onValueChange(option.value)}
                className="peer absolute inset-0 size-full cursor-pointer opacity-0 disabled:cursor-not-allowed"
              />
              <label
                htmlFor={optionId}
                className="pointer-events-none inline-flex min-h-10 items-center rounded-full border border-border-light bg-white px-3.5 py-2 text-sm font-medium whitespace-nowrap text-text transition-colors peer-checked:border-accent peer-checked:bg-accent peer-checked:font-semibold peer-hover:bg-secondary peer-checked:peer-hover:bg-accent peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-accent-tertiary peer-disabled:opacity-50 motion-reduce:transition-none"
              >
                {option.label}
              </label>
            </div>
          );
        })}
      </div>
      <FieldValidationMessage id={messageId} message={message} tone={tone} />
      {hint ? (
        <p id={hintId} className={fieldHintClass[tone]}>
          {hint}
        </p>
      ) : null}
    </fieldset>
  );
}
