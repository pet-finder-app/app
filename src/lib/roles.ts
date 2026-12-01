export const PLATFORM_ADMIN_ROLE = "platform_admin";

/** Navigation hint only; Go authorizes every administrative request. */
export function isPlatformAdmin(user: { roles: readonly string[] }) {
  return user.roles.includes(PLATFORM_ADMIN_ROLE);
}
