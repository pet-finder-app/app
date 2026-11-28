/**
 * Back destination from a `from` query parameter. Only same-origin paths are
 * accepted, so a crafted link cannot send people to another site.
 */
export function internalBackHref(
  from: string | string[] | undefined,
  fallback: string,
): string {
  const value = Array.isArray(from) ? from[0] : from;
  if (!value || !value.startsWith("/") || value.startsWith("//"))
    return fallback;
  if (value.includes("\\")) return fallback;
  return value;
}
