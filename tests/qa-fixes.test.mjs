import assert from "node:assert/strict";
import { test } from "node:test";
import "./resolve-app.mjs";

const { ApiError, requestJson } = await import("../src/lib/api/client.ts");
const { createQueryClient } = await import("../src/lib/api/query-client.ts");
const { secureSocketUrl } = await import("../src/lib/api/use-chat-socket.ts");
const { emailProblem, passwordProblem } =
  await import("../src/components/auth/credential-rules.ts");

const failWith = (t, status, payload) =>
  t.mock.method(globalThis, "fetch", async () =>
    Response.json(payload, { status }),
  );

test("Go problem codes reach ApiError", async (t) => {
  failWith(t, 410, {
    title: "Animal unavailable",
    status: 410,
    code: "animal_archived",
  });
  const error = await requestJson("/api/backend/v1/animals/a").catch((e) => e);
  assert.ok(error instanceof ApiError);
  assert.equal(error.status, 410);
  assert.equal(error.code, "animal_archived");
});

test("a generic 409 never suggests that an account already exists", async (t) => {
  failWith(t, 409, { title: "Conflict", status: 409 });
  const error = await requestJson("/api/backend/v1/x").catch((e) => e);
  assert.doesNotMatch(error.message, /cadastro já existe/);
});

test("successful mutations announce their message and refresh server data", async () => {
  const messages = [];
  let refreshes = 0;
  const client = createQueryClient({
    onSuccessMessage: (text) => messages.push(text),
    onServerDataChanged: () => refreshes++,
  });
  await client
    .getMutationCache()
    .build(client, {
      mutationFn: async () => null,
      meta: { invalidates: [["things"]], successMessage: "Feito." },
    })
    .execute(undefined);
  assert.deepEqual(messages, ["Feito."]);
  assert.equal(refreshes, 1);
});

test("credential rules mirror Go in Portuguese", () => {
  assert.equal(emailProblem(""), "Informe seu e-mail.");
  assert.match(emailProblem("ana@"), /e-mail válido/);
  assert.equal(emailProblem(" ana@example.com "), null);
  assert.match(passwordProblem("somenteletrasaqui"), /letra e um número/);
  assert.match(passwordProblem("curta1"), /12 a 72/);
  assert.equal(passwordProblem("senha-segura-123"), null);
});

test("chat ticket URLs stay as given outside secure pages", () => {
  assert.equal(secureSocketUrl("ws://api.test/ws"), "ws://api.test/ws");
});

test("an action refused for lack of a session asks to sign in", async () => {
  let prompts = 0;
  const client = createQueryClient({
    onAuthenticationRequired: () => prompts++,
  });
  const run = (meta) =>
    client
      .getMutationCache()
      .build(client, {
        mutationFn: async () => {
          throw new ApiError(401, "Sessão expirada.");
        },
        meta,
      })
      .execute(undefined)
      .catch(() => null);
  await run(undefined);
  // Public mutations (login with a wrong password) must not loop to login.
  await run({ isPublic: true });
  assert.equal(prompts, 1);
});
