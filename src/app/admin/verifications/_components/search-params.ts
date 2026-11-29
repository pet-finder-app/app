import {
  createLoader,
  createSerializer,
  parseAsString,
  parseAsStringLiteral,
} from "nuqs/server";

export const VERIFICATION_FILTER_STATUSES = [
  "submitted",
  "under_review",
  "approved",
  "rejected",
] as const;
export type VerificationFilterStatus =
  (typeof VERIFICATION_FILTER_STATUSES)[number];

export const VERIFICATION_SORTS = ["newest", "oldest"] as const;
export type VerificationSort = (typeof VERIFICATION_SORTS)[number];

/** URL state of the verification queue, shared by the queue and its detail pages. */
export const verificationQueueParams = {
  /** No status lists every verification. */
  status: parseAsStringLiteral(VERIFICATION_FILTER_STATUSES),
  /** Submission date order, newest first by default. */
  sort: parseAsStringLiteral(VERIFICATION_SORTS).withDefault("newest"),
  /** Verification open in the review sheet. */
  review: parseAsString,
};

export const loadVerificationQueueParams = createLoader(
  verificationQueueParams,
);
export const serializeVerificationQueueParams = createSerializer(
  verificationQueueParams,
);
