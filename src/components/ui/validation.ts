"use client";

import { useEffect, useRef, useState } from "react";

type ValidatedElement =
  HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement;

function isValidated(target: EventTarget | null): target is ValidatedElement {
  return (
    target instanceof HTMLInputElement ||
    target instanceof HTMLTextAreaElement ||
    target instanceof HTMLSelectElement
  );
}

const dateFormat = new Intl.DateTimeFormat("pt-BR", { timeZone: "UTC" });
const dateTimeFormat = new Intl.DateTimeFormat("pt-BR", {
  dateStyle: "short",
  timeStyle: "short",
  timeZone: "UTC",
});

/** Shows an input's min/max in Brazilian format when it is a date. */
function formatBound(element: ValidatedElement, bound: string): string {
  if (!(element instanceof HTMLInputElement)) return bound;
  if (element.type === "date")
    return dateFormat.format(new Date(`${bound}T00:00:00Z`));
  if (element.type === "datetime-local")
    return dateTimeFormat.format(new Date(`${bound}Z`));
  return Number.isFinite(Number(bound))
    ? Number(bound).toLocaleString("pt-BR")
    : bound;
}

/**
 * Portuguese text for the browser's constraint validation state, so messages
 * never depend on the browser's language.
 */
export function validationMessageFor(element: ValidatedElement): string {
  const validity = element.validity;
  const type = element instanceof HTMLInputElement ? element.type : "";
  if (validity.customError) return element.validationMessage;
  if (validity.valueMissing) {
    if (element instanceof HTMLSelectElement) return "Escolha uma opção.";
    if (type === "checkbox") return "Marque esta opção para continuar.";
    if (type === "radio") return "Escolha uma das opções.";
    if (type === "file") return "Selecione um arquivo.";
    return "Preencha este campo.";
  }
  if (validity.typeMismatch) {
    if (type === "email")
      return "Informe um e-mail válido, como nome@exemplo.com.";
    if (type === "url")
      return "Informe um endereço válido, começando com https://.";
    return "Informe um valor válido.";
  }
  if (validity.badInput) {
    if (type === "number") return "Informe um número.";
    if (type === "date" || type === "datetime-local")
      return "Informe uma data válida.";
    return "Informe um valor válido.";
  }
  if (validity.tooShort && !(element instanceof HTMLSelectElement)) {
    const length = element.value.length;
    return `Use pelo menos ${element.minLength} caracteres (agora ${length === 1 ? "1 caractere" : `${length} caracteres`}).`;
  }
  if (validity.tooLong && !(element instanceof HTMLSelectElement))
    return `Use no máximo ${element.maxLength} caracteres.`;
  if (validity.rangeUnderflow && element instanceof HTMLInputElement)
    return type === "date" || type === "datetime-local"
      ? `Escolha uma data a partir de ${formatBound(element, element.min)}.`
      : `O valor mínimo é ${formatBound(element, element.min)}.`;
  if (validity.rangeOverflow && element instanceof HTMLInputElement)
    return type === "date" || type === "datetime-local"
      ? `Escolha uma data até ${formatBound(element, element.max)}.`
      : `O valor máximo é ${formatBound(element, element.max)}.`;
  if (validity.stepMismatch) return "Informe um valor válido.";
  if (validity.patternMismatch)
    return element.title || "Use o formato indicado.";
  return "Verifique este campo.";
}

function firstInvalid(form: HTMLFormElement): ValidatedElement | undefined {
  for (const element of Array.from(form.elements))
    if (isValidated(element) && element.willValidate && !element.validity.valid)
      return element;
  return undefined;
}

/**
 * Replaces the browser's validation bubble (English on many devices, and
 * missing on iOS) with a Portuguese message rendered by the field. Attach the
 * returned ref to an element wrapping the control; `controlId` names the
 * visible control to mark and focus (e.g. the trigger of a Radix Select,
 * whose native select is hidden).
 */
export function useValidationMessage<T extends HTMLElement = HTMLDivElement>(
  controlId: string,
) {
  const ref = useRef<T>(null);
  const [message, setMessage] = useState<string | null>(null);
  useEffect(() => {
    const wrapper = ref.current;
    if (!wrapper) return;
    const control = () => document.getElementById(controlId);
    function mark(isInvalid: boolean) {
      const element = control();
      if (!element) return;
      if (isInvalid) element.setAttribute("data-invalid", "");
      else element.removeAttribute("data-invalid");
    }
    // Capture: `invalid` does not bubble, but capture reaches ancestors.
    function handleInvalid(event: Event) {
      const target = event.target;
      if (!isValidated(target)) return;
      event.preventDefault();
      setMessage(validationMessageFor(target));
      mark(true);
      if (target.form && firstInvalid(target.form) === target) {
        const visible = control();
        const focusTarget =
          visible && !(visible instanceof HTMLFieldSetElement)
            ? visible
            : target;
        focusTarget.focus();
      }
    }
    // Deferred: React re-renders (and controls update custom validity)
    // after this listener runs.
    function handleEdit(event: Event) {
      const target = event.target;
      if (!isValidated(target)) return;
      window.setTimeout(() => {
        if (!target.validity.valid) return;
        setMessage(null);
        mark(false);
      }, 0);
    }
    wrapper.addEventListener("invalid", handleInvalid, true);
    wrapper.addEventListener("input", handleEdit);
    wrapper.addEventListener("change", handleEdit);
    return () => {
      wrapper.removeEventListener("invalid", handleInvalid, true);
      wrapper.removeEventListener("input", handleEdit);
      wrapper.removeEventListener("change", handleEdit);
    };
  }, [controlId]);
  return { ref, message, messageId: `${controlId}-validation` };
}
