"use client";

import { Check, ChevronDown, ChevronUp } from "lucide-react";
import { Select as SelectPrimitive } from "radix-ui";
import { useEffect, useRef, useState } from "react";
import { cn } from "./cn";
import { shadowSoft } from "./elevation";
import {
  Field,
  fieldControlClass,
  useFieldA11y,
  type FieldBaseProps,
  type FieldTone,
} from "./field";
import styles from "./select.module.css";

const chevronClass: Record<FieldTone, string> = {
  photo: "text-text/65",
  primary: "text-neutral-600",
  light: "text-neutral-600",
  brutal: "text-neutral-900",
};

export type SelectOption = { value: string; label: string };

export type SelectProps = FieldBaseProps & {
  options: SelectOption[];
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  /** Text shown while no option is chosen; it cannot be selected. */
  placeholder?: string;
  name?: string;
  required?: boolean;
  disabled?: boolean;
  className?: string;
};

/** Radix reserves "" for "no selection", so an explicit empty option uses this value internally. */
const EMPTY_OPTION_VALUE = "__empty__";

function toItemValue(value: string) {
  return value === "" ? EMPTY_OPTION_VALUE : value;
}

/** Slightly longer than the CSS exit animation. */
const CLOSE_FALLBACK_MS = 200;

function fromItemValue(value: string) {
  return value === EMPTY_OPTION_VALUE ? "" : value;
}

/** Labelled select built on Radix Select, styled with the shared field tokens. */
export function Select({
  id,
  label,
  labelIcon,
  hint,
  invalid,
  errorId,
  tone = "light",
  options,
  placeholder,
  value,
  defaultValue,
  onValueChange,
  name,
  required,
  disabled,
  className,
}: SelectProps) {
  const { hintId, ...a11y } = useFieldA11y({ id, hint, invalid, errorId });
  const triggerRef = useRef<HTMLButtonElement>(null);
  // Modal <dialog> sheets live in the top layer; the list must render inside them.
  const [container, setContainer] = useState<HTMLElement | null>(null);
  const hasEmptyOption = options.some((option) => option.value === "");

  function mapValue(next: string | undefined) {
    if (next === undefined) return undefined;
    return hasEmptyOption ? toItemValue(next) : next;
  }

  // Radix unmounts the list as soon as it closes, so keep it open while the exit animation plays.
  const [isOpen, setIsOpen] = useState(false);
  const [isClosing, setIsClosing] = useState(false);
  const closeTimerRef = useRef<number | null>(null);

  useEffect(
    () => () => {
      if (closeTimerRef.current !== null)
        window.clearTimeout(closeTimerRef.current);
    },
    [],
  );

  function finishClose() {
    if (closeTimerRef.current !== null)
      window.clearTimeout(closeTimerRef.current);
    closeTimerRef.current = null;
    setIsClosing(false);
    setIsOpen(false);
  }

  function handleOpenChange(nextOpen: boolean) {
    if (nextOpen) {
      setContainer(triggerRef.current?.closest("dialog") ?? null);
      setIsOpen(true);
      return;
    }
    if (isClosing) return;
    setIsClosing(true);
    // Fallback for environments where animationend never fires.
    closeTimerRef.current = window.setTimeout(finishClose, CLOSE_FALLBACK_MS);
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
      <SelectPrimitive.Root
        name={name ?? id}
        value={mapValue(value)}
        defaultValue={mapValue(defaultValue)}
        onValueChange={(next) => onValueChange?.(fromItemValue(next))}
        open={isOpen}
        onOpenChange={handleOpenChange}
        required={required}
        disabled={disabled}
      >
        <SelectPrimitive.Trigger
          ref={triggerRef}
          id={id}
          className={cn(
            fieldControlClass[tone],
            "flex cursor-pointer items-center justify-between gap-2 text-left disabled:cursor-not-allowed data-[placeholder]:text-neutral-600 data-[state=open]:border-primary data-[state=open]:ring-2 data-[state=open]:ring-primary/30 [&>span]:line-clamp-1",
            className,
          )}
          {...a11y}
        >
          <SelectPrimitive.Value placeholder={placeholder} />
          <SelectPrimitive.Icon asChild>
            <ChevronDown
              className={cn(
                "size-5 shrink-0 transition-transform motion-reduce:transition-none [[data-state=open]>&]:rotate-180",
                chevronClass[tone],
              )}
              aria-hidden="true"
            />
          </SelectPrimitive.Icon>
        </SelectPrimitive.Trigger>
        <SelectPrimitive.Portal container={container}>
          <SelectPrimitive.Content
            position="popper"
            sideOffset={6}
            data-closing={isClosing || undefined}
            onAnimationEnd={(event) => {
              if (isClosing && event.target === event.currentTarget)
                finishClose();
            }}
            className={cn(
              "relative z-50 max-h-(--radix-select-content-available-height) min-w-(--radix-select-trigger-width) overflow-hidden rounded-2xl border border-border-light bg-white text-neutral-900",
              shadowSoft.lg,
              styles.content,
            )}
          >
            <SelectPrimitive.ScrollUpButton className="flex cursor-default items-center justify-center py-1 text-neutral-600">
              <ChevronUp className="size-4" aria-hidden="true" />
            </SelectPrimitive.ScrollUpButton>
            <SelectPrimitive.Viewport className="max-h-72 scroll-my-1 p-1">
              {options.map((option) => (
                <SelectPrimitive.Item
                  key={option.value}
                  value={toItemValue(option.value)}
                  className="relative flex w-full cursor-pointer items-center rounded-xl py-2.5 pr-9 pl-3 text-sm outline-none select-none data-[disabled]:pointer-events-none data-[disabled]:opacity-50 data-[highlighted]:bg-secondary data-[state=checked]:font-semibold"
                >
                  <SelectPrimitive.ItemText>
                    {option.label}
                  </SelectPrimitive.ItemText>
                  <span className="absolute right-3 flex size-4 items-center justify-center">
                    <SelectPrimitive.ItemIndicator>
                      <Check
                        className="size-4 text-accent-tertiary"
                        strokeWidth={2.75}
                        aria-hidden="true"
                      />
                    </SelectPrimitive.ItemIndicator>
                  </span>
                </SelectPrimitive.Item>
              ))}
            </SelectPrimitive.Viewport>
            <SelectPrimitive.ScrollDownButton className="flex cursor-default items-center justify-center py-1 text-neutral-600">
              <ChevronDown className="size-4" aria-hidden="true" />
            </SelectPrimitive.ScrollDownButton>
          </SelectPrimitive.Content>
        </SelectPrimitive.Portal>
      </SelectPrimitive.Root>
    </Field>
  );
}
