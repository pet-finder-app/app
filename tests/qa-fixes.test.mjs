import assert from "node:assert/strict";
import { test } from "node:test";
import "./resolve-app.mjs";

const { ApiError, requestJson } = await import("../src/lib/api/client.ts");
const { secureSocketUrl } = await import("../src/lib/api/use-chat-socket.ts");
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

test("chat ticket URLs stay as given outside secure pages", () => {
  assert.equal(secureSocketUrl("ws://api.test/ws"), "ws://api.test/ws");
});
