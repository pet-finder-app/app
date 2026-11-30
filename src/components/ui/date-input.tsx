"use client";

import { useEffect, useRef, useState, type ChangeEvent } from "react";
import { cn } from "./cn";
import {
  Field,
  fieldControlClass,
  useFieldA11y,
  type FieldBaseProps,
} from "./field";

type DateInputBaseProps = FieldBaseProps & {
  required?: boolean;
  disabled?: boolean;
  className?: string;
};

export type DateInputProps = DateInputBaseProps & {
  /** ISO date (`YYYY-MM-DD`), or "" when empty or incomplete. */
  value: string;
  onValueChange: (value: string) => void;
  /** ISO dates. */
  min?: string;
  max?: string;
};

export type DateTimeInputProps = DateInputBaseProps & {
  /** Local date and time (`YYYY-MM-DDTHH:mm`), or "" when incomplete. */
  value: string;
  onValueChange: (value: string) => void;
  /** Local date and time, like `value`. */
  min?: string;
  max?: string;
};

const dateFormat = new Intl.DateTimeFormat("pt-BR", { timeZone: "UTC" });

function maskDate(text: string): string {
  const digits = text.replace(/\D/g, "").slice(0, 8);
  return [digits.slice(0, 2), digits.slice(2, 4), digits.slice(4)]
    .filter(Boolean)
    .join("/");
}

function maskTime(text: string): string {
  const digits = text.replace(/\D/g, "").slice(0, 4);
  return digits.length > 2
    ? `${digits.slice(0, 2)}:${digits.slice(2)}`
    : digits;
}

/** `dd/mm/aaaa` → `YYYY-MM-DD`, or null when incomplete or not a real date. */
function parseDate(text: string): string | null {
  const match = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(text);
  if (!match) return null;
  const [, day, month, year] = match;
  const iso = `${year}-${month}-${day}`;
  const date = new Date(`${iso}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) &&
    date.toISOString().slice(0, 10) === iso
    ? iso
    : null;
}

function parseTime(text: string): string | null {
  const match = /^(\d{2}):(\d{2})$/.exec(text);
  return match && Number(match[1]) < 24 && Number(match[2]) < 60 ? text : null;
}

function combine(dateText: string, timeText: string): string {
  const date = parseDate(dateText);
  const time = parseTime(timeText);
  return date && time ? `${date}T${time}` : "";
}

function formatDate(iso: string): string {
  const [year, month, day] = iso.slice(0, 10).split("-");
  return year && month && day ? `${day}/${month}/${year}` : "";
}

function formatIsoDate(iso: string): string {
  return dateFormat.format(new Date(`${iso.slice(0, 10)}T00:00:00Z`));
}

/** Custom validity in Portuguese, read by `useValidationMessage`. */
function dateProblem(
  text: string,
  iso: string | null,
  min?: string,
  max?: string,
): string {
  if (!text) return "";
  if (text.length < 10) return "Complete a data no formato dd/mm/aaaa.";
  if (!iso) return "Informe uma data que exista.";
  if (min && iso < min.slice(0, 10))
    return `Escolha uma data a partir de ${formatIsoDate(min)}.`;
  if (max && iso > max.slice(0, 10))
    return `Escolha uma data até ${formatIsoDate(max)}.`;
  return "";
}

/**
 * Keeps what the person typed while the parent only stores complete values.
 * The text is replaced only when the parent's value changes to something the
 * text would not produce (a reset or a value loaded from the server).
 */
function useMaskedState<S>(
  value: string,
  fromValue: (value: string) => S,
  toValue: (state: S) => string,
) {
  const [state, setState] = useState(() => fromValue(value));
  const [lastValue, setLastValue] = useState(value);
  if (value !== lastValue) {
    setLastValue(value);
    if (value !== toValue(state)) setState(fromValue(value));
  }
  return [state, setState] as const;
}

function useCustomValidity(message: string) {
  const ref = useRef<HTMLInputElement>(null);
  useEffect(() => {
    ref.current?.setCustomValidity(message);
  }, [message]);
  return ref;
}

/** Date typed as `dd/mm/aaaa`, independent of the browser's language. */
export function DateInput({
  id,
  label,
  labelIcon,
  hint,
  invalid,
  errorId,
  tone = "light",
  value,
  onValueChange,
  min,
  max,
  required,
  disabled,
  className,
}: DateInputProps) {
  const { hintId, ...a11y } = useFieldA11y({ id, hint, invalid, errorId });
  const [text, setText] = useMaskedState(
    value,
    formatDate,
    (current) => parseDate(current) ?? "",
  );
  const iso = parseDate(text);
  const ref = useCustomValidity(dateProblem(text, iso, min, max));

  function handleChange(event: ChangeEvent<HTMLInputElement>) {
    const next = maskDate(event.target.value);
    setText(next);
    onValueChange(parseDate(next) ?? "");
  }

  return (
    <Field
      id={id}
      label={label}
      labelIcon={labelIcon}
      hint={hint}
      hintId={hintId}
      tone={tone}
    >
      <input
        ref={ref}
        id={id}
        name={id}
        type="text"
        inputMode="numeric"
        autoComplete="off"
        placeholder="dd/mm/aaaa"
        maxLength={10}
        required={required}
        disabled={disabled}
        value={text}
        onChange={handleChange}
        className={cn(fieldControlClass[tone], className)}
        {...a11y}
      />
    </Field>
  );
}

/** Date (`dd/mm/aaaa`) and 24-hour time (`hh:mm`) in local time. */
export function DateTimeInput({
  id,
  label,
  labelIcon,
  hint,
  invalid,
  errorId,
  tone = "light",
  value,
  onValueChange,
  min,
  max,
  required,
  disabled,
  className,
}: DateTimeInputProps) {
  const { hintId, ...a11y } = useFieldA11y({ id, hint, invalid, errorId });
  const [texts, setTexts] = useMaskedState(
    value,
    (current) => ({ date: formatDate(current), time: current.slice(11, 16) }),
    (current) => combine(current.date, current.time),
  );
  const dateText = texts.date;
  const timeText = texts.time;
  const date = parseDate(dateText);
  const time = parseTime(timeText);
  const combined = date && time ? `${date}T${time}` : null;
  let dateMessage = dateProblem(dateText, date, min, max);
  let timeMessage = "";
  if (dateText && !timeText) timeMessage = "Informe a hora.";
  else if (timeText && !dateText) dateMessage = "Informe a data.";
  else if (timeText && timeText.length < 5)
    timeMessage = "Complete a hora no formato hh:mm.";
  else if (timeText && !time) timeMessage = "Informe uma hora válida.";
  else if (combined && min && combined < min)
    dateMessage = `Escolha um horário a partir de ${formatIsoDate(min)} às ${min.slice(11, 16)}.`;
  else if (combined && max && combined > max)
    dateMessage = `Escolha um horário até ${formatIsoDate(max)} às ${max.slice(11, 16)}.`;
  const dateRef = useCustomValidity(dateMessage);
  const timeRef = useCustomValidity(timeMessage);

  function update(next: { date: string; time: string }) {
    setTexts(next);
    onValueChange(combine(next.date, next.time));
  }

  return (
    <Field
      id={id}
      label={label}
      labelIcon={labelIcon}
      hint={hint}
      hintId={hintId}
      tone={tone}
    >
      <div className="grid grid-cols-[minmax(0,1fr)_6.5rem] gap-2">
        <input
          ref={dateRef}
          id={id}
          name={id}
          type="text"
          inputMode="numeric"
          autoComplete="off"
          placeholder="dd/mm/aaaa"
          maxLength={10}
          required={required}
          disabled={disabled}
          value={dateText}
          onChange={(event) =>
            update({ date: maskDate(event.target.value), time: timeText })
          }
          className={cn(fieldControlClass[tone], className)}
          {...a11y}
        />
        <input
          ref={timeRef}
          id={`${id}-time`}
          name={`${id}-time`}
          type="text"
          inputMode="numeric"
          autoComplete="off"
          placeholder="hh:mm"
          maxLength={5}
          required={required}
          disabled={disabled}
          aria-label={`${label}: hora`}
          value={timeText}
          onChange={(event) =>
            update({ date: dateText, time: maskTime(event.target.value) })
          }
          className={cn(fieldControlClass[tone], className)}
          aria-describedby={a11y["aria-describedby"]}
          aria-invalid={a11y["aria-invalid"]}
        />
      </div>
    </Field>
  );
}
