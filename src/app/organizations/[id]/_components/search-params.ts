import { parseAsStringLiteral } from "nuqs/server";

export const ORGANIZATION_TABS = ["animals", "posts"] as const;
export type OrganizationTab = (typeof ORGANIZATION_TABS)[number];

/** URL state of the public organization profile. */
export const organizationProfileParams = {
  tab: parseAsStringLiteral(ORGANIZATION_TABS).withDefault("animals"),
};
