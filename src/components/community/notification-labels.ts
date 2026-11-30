import type { NotificationResponse } from "@/lib/backend/contracts";

/** Notification kinds Go writes; titles and bodies come from Go itself. */
export const NOTIFICATION_KINDS = [
  "application",
  "post",
  "appointment",
  "surrender",
  "donation",
  "followup",
  "followup_due",
  "verification",
  "follower",
  "animal_submission",
] as const;
export type NotificationKind = (typeof NOTIFICATION_KINDS)[number];

export const isNotificationKind = (kind: string): kind is NotificationKind =>
  (NOTIFICATION_KINDS as readonly string[]).includes(kind);

export type NotificationTarget = Pick<
  NotificationResponse,
  "kind" | "subjectId" | "applicationId" | "audience"
>;

const segment = encodeURIComponent;

/** `/adopter/...` for the requester side of a case, `/ngo/...` for members. */
const sidePath = (audience: NotificationTarget["audience"], path: string) =>
  `${audience === "organization" ? "/ngo" : "/adopter"}/${path}`;

const adoptionPath = ({ applicationId, audience }: NotificationTarget) =>
  applicationId
    ? sidePath(audience, `adoptions/${segment(applicationId)}`)
    : null;

const followUpPath = ({ applicationId, subjectId }: NotificationTarget) =>
  applicationId
    ? `/adoptions/${segment(applicationId)}/follow-ups/${segment(subjectId)}`
    : null;

/** One resolver per kind: adding a kind without a page fails type checks. */
const RESOLVERS: Record<
  NotificationKind,
  (target: NotificationTarget) => string | null
> = {
  // The subject is the application itself, so it backs up a missing id.
  application: (n) =>
    adoptionPath({ ...n, applicationId: n.applicationId ?? n.subjectId }),
  appointment: adoptionPath,
  followup: followUpPath,
  followup_due: followUpPath,
  donation: (n) =>
    n.audience === "organization"
      ? `/ngo/donations/${segment(n.subjectId)}`
      : `/adopter/donate/history/${segment(n.subjectId)}`,
  surrender: (n) => sidePath(n.audience, `surrenders/${segment(n.subjectId)}`),
  post: (n) => `/feed/posts/${segment(n.subjectId)}`,
  // Go addresses verification results to the person who submitted them:
  // personal results to the person, organization results as a member.
  verification: (n) =>
    n.audience === "organization" ? "/ngo/settings" : "/me",
  // Followers have no page of their own; the notification only informs.
  follower: () => null,
  // The subject is the referred animal, reviewed from its edit page.
  animal_submission: (n) => `/ngo/pets/${segment(n.subjectId)}/edit`,
};

/** Where a notification's subject can be opened, or null when no page fits. */
export function notificationHref(target: NotificationTarget): string | null {
  return isNotificationKind(target.kind)
    ? RESOLVERS[target.kind](target)
    : null;
}
