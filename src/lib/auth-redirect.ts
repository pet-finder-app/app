const PUBLIC_PATHS = new Set([
  "/login",
  "/register",
  "/forgot-password",
  "/reset-password",
  "/terms",
  "/privacy",
]);

export function isPublicPath(pathname: string): boolean {
  return PUBLIC_PATHS.has(pathname.replace(/\/+$/, ""));
}

/**
 * Pages anyone may read; a session, when present, adds personal actions.
 * Listed animals and NGO profiles can be shared outside the app this way.
 */
export function isOptionalAuthPath(pathname: string): boolean {
  return /^\/(?:pets|organizations)\/[^/]+\/?$/.test(pathname);
}

/** Login (or registration) that returns to `page` afterwards. */
export function authUrl(path: "/login" | "/register", page: string): string {
  return page === "/" ? path : `${path}?${new URLSearchParams({ page })}`;
}

export function loginUrl(page: string): string {
  return `/login?${new URLSearchParams({ page })}`;
}

export function redirectPage(value: unknown): string {
  if (typeof value !== "string" || !value.startsWith("/")) return "/";
  const origin = "https://petfinder.invalid";
  try {
    const url = new URL(value, origin);
    if (
      url.origin !== origin ||
      isPublicPath(url.pathname) ||
      /^\/(?:api|_next)(?:\/|$)/.test(url.pathname)
    )
      return "/";
    return `${url.pathname}${url.search}${url.hash}`;
  } catch {
    return "/";
  }
}
