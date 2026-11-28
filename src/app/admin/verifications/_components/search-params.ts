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

/** URL state of the verification queue, shared by the queue and its detail pages. */
export const verificationQueueParams = {
  /** No status lists every verification. */
  status: parseAsStringLiteral(VERIFICATION_FILTER_STATUSES),
  /** Verification open in the review sheet. */
  review: parseAsString,
};

export const loadVerificationQueueParams = createLoader(
  verificationQueueParams,
);
export const serializeVerificationQueueParams = createSerializer(
  verificationQueueParams,
);
