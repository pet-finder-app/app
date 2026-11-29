import { Input, type InputProps } from "./input";

export type StateCodeInputProps = Omit<
  InputProps,
  "label" | "value" | "onChange" | "minLength" | "maxLength"
> & {
  /** Defaults to "Estado (UF)". */
  label?: string;
  value: string;
  onValueChange: (value: string) => void;
};

/** Two uppercase letters; drops digits, accents and anything past the second. */
export function toStateCode(value: string): string {
  return value
    .replace(/[^a-z]/gi, "")
    .toUpperCase()
    .slice(0, 2);
}

/**
 * Two-letter state code (UF), as Go stores it in `state_code`. Browser address
 * autofill stays off: it often fills full names, which would truncate wrongly.
 */
export function StateCodeInput({
  label = "Estado (UF)",
  placeholder = "Ex.: SP",
  value,
  onValueChange,
  ...props
}: StateCodeInputProps) {
  return (
    <Input
      label={label}
      placeholder={placeholder}
      autoCapitalize="characters"
      autoComplete="off"
      {...props}
      value={value}
      minLength={2}
      maxLength={2}
      onChange={(event) => onValueChange(toStateCode(event.target.value))}
    />
  );
}
