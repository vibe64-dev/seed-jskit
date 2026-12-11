import assert from "node:assert/strict";
import test from "node:test";
import { createServer } from "../../server.js";
import { resolveRuntimeEnv } from "../../server/lib/runtimeEnv.js";

test("GET /api/health answers while the database answers", async (context) => {
  const app = await createServer({ runtimeEnv: resolveRuntimeEnv() });
  context.after(() => app.close());
  const response = await app.inject({
    method: "GET",
    url: "/api/health"
  });

  assert.equal(response.statusCode, 200);
  assert.deepEqual(response.json(), { ok: true, checks: { database: { ok: true } }, app: "myapp" });
});

test("GET /api/health answers 503 while the database cannot be reached", async (context) => {
  const runtimeEnv = { ...resolveRuntimeEnv(), DATABASE_URL: "", DB_HOST: "127.0.0.1", DB_PORT: "9" };
  const app = await createServer({ runtimeEnv });
  context.after(() => app.close());
  const response = await app.inject({
    method: "GET",
    url: "/api/health"
  });

  assert.equal(response.statusCode, 503);
  assert.deepEqual(response.json(), { ok: false, checks: { database: { ok: false } }, app: "myapp" });
});

// A proxy on the same machine (loopback), such as the one a host puts in front of the app, names each visitor in
// X-Forwarded-For: request.ip, the logs and the per-address rate limits see that visitor. A client that is no trusted
// proxy cannot choose its own address with the header.
test("a visitor behind a proxy on the same machine keeps their own address", async (context) => {
  const app = await createServer({ runtimeEnv: { ...resolveRuntimeEnv(), TRUSTED_PROXIES: "", MOBILYNET_EDGE_ADDRESSES: "" } });
  context.after(() => app.close());
  app.get("/api/test/client-address", async (request) => ({ ip: request.ip }));
  const clientAddress = async (remoteAddress) => (await app.inject({
    method: "GET",
    url: "/api/test/client-address",
    remoteAddress,
    headers: { "x-forwarded-for": "203.0.113.7" }
  })).json().ip;

  assert.equal(await clientAddress("127.0.0.1"), "203.0.113.7");
  assert.equal(await clientAddress("198.51.100.9"), "198.51.100.9");
});
