import assert from "node:assert/strict";
import { test } from "node:test";
import {
  animal,
  application,
  collection,
  organization,
} from "./fixtures/backend.mjs";
import "./resolve-app.mjs";

const { createQueryClient } = await import("../src/lib/api/query-client.ts");
const { apiMutations } = await import("../src/lib/api/mutations.ts");
const { queryKeys } = await import("../src/lib/api/keys.ts");
const execute = (client, options, input) =>
  client.getMutationCache().build(client, options).execute(input);

test("unlike refreshes an active composed feed after its preference dependency becomes stale", async (t) => {
  const { QueryObserver } = await import("@tanstack/react-query");
  const { preferencesOptions } = await import("../src/lib/api/queries.ts");
  let markRefetched;
  const refetched = new Promise((resolve) => (markRefetched = resolve));
  const client = createQueryClient({ onServerDataChanged: markRefetched });
  t.after(() => client.clear());
  let isLiked = true;
  t.mock.method(globalThis, "fetch", async (_url, options) => {
    if (options.method === "DELETE") {
      isLiked = false;
      return new Response(null, { status: 204 });
    }
    return Response.json(
      collection(
        isLiked
          ? [
              {
                ...animal,
                organization_name: organization.name,
                organization_slug: null,
                preference: "liked",
                preference_updated_at: null,
              },
            ]
          : [],
      ),
    );
  });
  const feed = {
    queryKey: queryKeys.feed("liked", "none"),
    queryFn: () => client.fetchQuery(preferencesOptions("liked")),
  };
  await client.fetchQuery(feed);
  const observer = new QueryObserver(client, feed);
  const unsubscribe = observer.subscribe(() => undefined);
  t.after(unsubscribe);
  assert.equal(client.getQueryData(feed.queryKey).items.length, 1);
  await execute(client, apiMutations.like(), {
    type: "pet",
    id: animal.id,
    liked: true,
  });
  await refetched;
  assert.equal(client.getQueryData(feed.queryKey).items.length, 0);
});

test("a mutation settles without waiting for the related refetches", async (t) => {
  const { QueryObserver } = await import("@tanstack/react-query");
  const { preferencesOptions } = await import("../src/lib/api/queries.ts");
  const client = createQueryClient();
  t.after(() => client.clear());
  let releaseRefetch;
  const refetchGate = new Promise((resolve) => (releaseRefetch = resolve));
  let reads = 0;
  t.mock.method(globalThis, "fetch", async (_url, options) => {
    if (options.method === "DELETE") return new Response(null, { status: 204 });
    reads += 1;
    if (reads > 1) await refetchGate;
    return Response.json(collection([]));
  });
  const preferences = preferencesOptions("liked");
  await client.fetchQuery(preferences);
  const observer = new QueryObserver(client, preferences);
  t.after(observer.subscribe(() => undefined));
  await execute(client, apiMutations.like(), {
    type: "pet",
    id: animal.id,
    liked: true,
  });
  assert.equal(client.isFetching(), 1);
  releaseRefetch();
});

test("an application decision shows Go's new status before the refetch", async (t) => {
  const { applicationOptions } = await import("../src/lib/api/queries.ts");
  const client = createQueryClient();
  t.after(() => client.clear());
  const detail = {
    application: {
      ...application,
      adopter_avatar_url: "",
      adopter_email: "adotante@example.com",
      adopter_name: "Adotante",
      adopter_verification_status: "unverified",
      animal_name: animal.name,
      animal_status: animal.status,
      organization_name: organization.name,
    },
    conversations: [],
    history: [],
  };
  let decided = false;
  t.mock.method(globalThis, "fetch", async (_url, options) => {
    if (options?.method === "POST") {
      decided = true;
      return Response.json({
        ...application,
        status: "more_information_requested",
        decision_reason: "Conte mais sobre sua casa.",
      });
    }
    // Hold the detail refetch so only the decision response can update it.
    if (decided) return new Promise(() => undefined);
    return Response.json(detail);
  });
  await client.fetchQuery(applicationOptions(application.id));
  await execute(client, apiMutations.applicationDecision(), {
    id: application.id,
    decision: "needs_information",
    reason: "Conte mais sobre sua casa.",
  });
  const cached = client.getQueryData(
    applicationOptions(application.id).queryKey,
  );
  assert.equal(cached.application.status, "more_information_requested");
  assert.equal(cached.application.decisionReason, "Conte mais sobre sua casa.");
  assert.equal(cached.application.organizationName, organization.name);
});
