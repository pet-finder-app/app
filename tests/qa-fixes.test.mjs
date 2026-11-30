import assert from "node:assert/strict";
import { test } from "node:test";
import "./resolve-app.mjs";

const { secureSocketUrl } = await import("../src/lib/api/use-chat-socket.ts");

test("chat ticket URLs stay as given outside secure pages", () => {
  assert.equal(secureSocketUrl("ws://api.test/ws"), "ws://api.test/ws");
});
