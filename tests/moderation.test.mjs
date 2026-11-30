import assert from "node:assert/strict";
import { test } from "node:test";
import "./resolve-app.mjs";

const { createQueryClient } = await import("../src/lib/api/query-client.ts");
const { apiMutations } = await import("../src/lib/api/mutations.ts");
const { queryKeys } = await import("../src/lib/api/keys.ts");
const {
  reportQueueOptions,
  verificationHistoryOptions,
  verificationQueueOptions,
} = await import("../src/lib/api/queries.ts");
const execute = (client, options, input) =>
  client.getMutationCache().build(client, options).execute(input);

const report = {
  id: "report",
  reporter_id: "reporter",
  organization_id: "org",
  animal_id: null,
  application_id: null,
  conversation_id: null,
  message_id: null,
  post_id: "post",
  category: "fraud",
  description: "Pediu pagamento antecipado.",
  status: "open",
  priority: "normal",
  assigned_to: null,
  resolution: null,
  resolved_by: null,
  resolved_at: null,
  created_at: "2026-11-20T12:00:00Z",
  updated_at: "2026-11-20T12:00:00Z",
};

test("report queue pages with Go's total and keeps the reporter name", async (t) => {
  const client = createQueryClient();
  t.after(() => client.clear());
  const requested = [];
  t.mock.method(globalThis, "fetch", async (url) => {
    requested.push(url);
    const page = Number(new URL(url, "http://app").searchParams.get("page"));
    return Response.json({
      items: [{ ...report, id: `report-${page}`, reporter_name: "Ana" }],
      page: { page, page_size: 1, total: 2 },
    });
  });
  const options = reportQueueOptions();
  const result = await client.fetchInfiniteQuery(options);
  assert.equal(result.pages[0].items[0].reporterName, "Ana");
  assert.equal(result.pages[0].items[0].postId, "post");
  assert.equal(options.getNextPageParam(result.pages[0]), 2);
  assert.match(requested[0], /^\/api\/backend\/v1\/reports\?page=1&/);
  assert.match(requested[0], /status=active/);
  await client.fetchInfiniteQuery(reportQueueOptions("closed"));
  assert.match(requested.at(-1), /status=closed/);
});

test("closing a report PATCHes status and resolution and refreshes reports", async (t) => {
  const client = createQueryClient();
  t.after(() => client.clear());
  client.setQueryData(queryKeys.reportQueue, { pages: [], pageParams: [] });
  t.mock.method(globalThis, "fetch", async (url, options) => {
    assert.equal(url, "/api/backend/v1/reports/report");
    assert.equal(options.method, "PATCH");
    assert.deepEqual(JSON.parse(options.body), {
      status: "dismissed",
      resolution: "Sem indícios de fraude.",
    });
    return Response.json({
      ...report,
      status: "dismissed",
      resolution: "Sem indícios de fraude.",
    });
  });
  const updated = await execute(client, apiMutations.updateReport(), {
    id: "report",
    status: "dismissed",
    resolution: "Sem indícios de fraude.",
  });
  assert.equal(updated.status, "dismissed");
  assert.equal(client.getQueryState(queryKeys.reportQueue).isInvalidated, true);
});

test("verification history carries document file details for applicants", async (t) => {
  const client = createQueryClient();
  t.after(() => client.clear());
  t.mock.method(globalThis, "fetch", async (url) => {
    assert.equal(url, "/api/backend/v1/me/verification");
    return Response.json({
      items: [
        {
          id: "v1",
          evidence: { documents: ["https://api/v1/media/a", "https://x/id"] },
          status: "submitted",
          reason: null,
          submitted_by: "me",
          reviewed_by: null,
          created_at: "2026-11-20T12:00:00Z",
          reviewed_at: null,
          documents: [
            {
              url: "https://api/v1/media/a",
              filename: "rg.pdf",
              content_type: "application/pdf",
              byte_size: 2048,
            },
            {
              url: "https://x/id",
              filename: null,
              content_type: null,
              byte_size: null,
            },
          ],
        },
      ],
    });
  });
  const history = await client.fetchQuery(verificationHistoryOptions());
  const [own, external] = history.items[0].documents;
  assert.equal(own.filename, "rg.pdf");
  assert.equal(own.byteSize, 2048);
  assert.equal(external.byteSize, null);
});

test("verification queue asks Go for the chosen submission order", async (t) => {
  const client = createQueryClient();
  t.after(() => client.clear());
  const requested = [];
  t.mock.method(globalThis, "fetch", async (url) => {
    requested.push(new URL(url, "http://app").searchParams);
    return Response.json({
      items: [],
      page: { page: 1, page_size: 50, total: 0 },
    });
  });
  await client.fetchQuery(verificationQueueOptions("submitted"));
  await client.fetchQuery(verificationQueueOptions("submitted", "oldest"));
  assert.deepEqual(
    requested.map((params) => [params.get("status"), params.get("sort")]),
    [
      ["submitted", "newest"],
      ["submitted", "oldest"],
    ],
  );
});
