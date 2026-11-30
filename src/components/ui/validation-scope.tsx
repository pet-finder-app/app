"use client";

import type { ReactNode } from "react";
import { cn } from "./cn";
import type { FieldTone } from "./field";
import { useValidationMessage } from "./validation";

type ValidationScopeProps = {
  /** Id of the visible control inside the scope. */
  controlId: string;
  tone?: FieldTone;
  className?: string;
  children: ReactNode;
  /** Rendered after the validation message, such as the field hint. */
  after?: ReactNode;
};

/**
 * Client wrapper that shows the Portuguese validation message of the control
 * it contains, so server-rendered field primitives stay server components.
 */
export function ValidationScope({
  controlId,
  tone = "light",
  className,
  children,
  after,
}: ValidationScopeProps) {
  const { ref, message, messageId } = useValidationMessage(controlId);
  return (
    <div ref={ref} className={cn("flex flex-col", className)}>
      {children}
      <FieldValidationMessage id={messageId} message={message} tone={tone} />
      {after}
    </div>
  );
}

const validationClass: Record<FieldTone, string> = {
  photo: "text-sm font-semibold text-text-light",
  primary: "text-xs font-semibold text-red-800",
  light: "text-xs font-semibold text-red-700",
  brutal: "text-xs font-semibold text-red-700",
};

type FieldValidationMessageProps = {
  id: string;
  message: string | null;
  tone?: FieldTone;
};

/** Portuguese constraint-validation message from `useValidationMessage`. */
export function FieldValidationMessage({
  id,
  message,
  tone = "light",
}: FieldValidationMessageProps) {
  return message ? (
    <p id={id} role="alert" className={validationClass[tone]}>
      {message}
    </p>
  ) : null;
}
