/** Portuguese checks run before credentials reach Go, which still decides. */

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const PASSWORD_RULE =
  "A senha deve ter de 12 a 72 caracteres, com pelo menos uma letra e um número.";

/** Null when the e-mail looks valid, otherwise what to fix. */
export function emailProblem(email: string): string | null {
  const value = email.trim();
  if (!value) return "Informe seu e-mail.";
  if (!EMAIL_PATTERN.test(value))
    return "Informe um e-mail válido, como nome@exemplo.com.";
  return null;
}

/** Mirrors Go's rule: 12 to 72 bytes with at least one letter and one number. */
export function passwordProblem(password: string): string | null {
  const bytes = new TextEncoder().encode(password).length;
  if (
    bytes < 12 ||
    bytes > 72 ||
    !/\p{L}/u.test(password) ||
    !/\p{N}/u.test(password)
  )
    return PASSWORD_RULE;
  return null;
}
