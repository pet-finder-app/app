import { createSerializer, parseAsString } from "nuqs/server";

/** URL state of the report queue. */
export const reportQueueParams = {
  /** Report open in the review sheet. */
  report: parseAsString,
};

export const serializeReportQueueParams = createSerializer(reportQueueParams);
