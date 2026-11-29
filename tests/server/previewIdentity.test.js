import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { createServer } from "node:net";
import test from "node:test";

// Vibe64 runs tools/preview-identity (genesis/stack.md's Preview identity) with one request in its protocol on stdin,
// and the two exchange values in the environment, and reads one JSON answer on stdout.
const PROTOCOL = "vibe64.preview-identity.command.v1";

async function closedLoopbackOrigin() {
  const server = createServer();
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const { port } = server.address();
  await new Promise((resolve) => server.close(resolve));
  return `http://127.0.0.1:${port}`;
}

function answer(origin, values) {
  const env = { ...process.env, ...values };
  for (const name of ["AUTH_DEV_BYPASS_ENABLED", "AUTH_DEV_BYPASS_SECRET"]) if (!(name in values)) delete env[name];
  const request = { protocol: PROTOCOL, requestId: "request-1", operation: "logout", target: { origin } };
  const run = spawnSync(process.execPath, ["tools/preview-identity"], {
    input: JSON.stringify(request),
    encoding: "utf8",
    env
  });
  assert.equal(run.status, 0, run.stderr);
  const { protocol, requestId, ok, code } = JSON.parse(run.stdout);
  return { protocol, requestId, ok, code };
}

test("the Preview identity command answers Vibe64's protocol, exchanging only with the values Vibe64 supplies", async () => {
  const origin = await closedLoopbackOrigin();
  assert.deepEqual(answer(origin, {}), {
    protocol: PROTOCOL, requestId: "request-1", ok: false, code: "jskit_managed_preview_identity_disabled"
  });
  // With both values it signs the browser out at the target, which here answers nothing: unreachable, not refused.
  assert.deepEqual(answer(origin, { AUTH_DEV_BYPASS_ENABLED: "true", AUTH_DEV_BYPASS_SECRET: "test-only-exchange-secret" }), {
    protocol: PROTOCOL, requestId: "request-1", ok: false, code: "jskit_managed_preview_identity_unreachable"
  });
});
