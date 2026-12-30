import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { readFileSync } from "node:fs";
import test from "node:test";
import { promisify } from "node:util";
import { createServer } from "../../server.js";
import { DEVELOPMENT_ACCOUNT, seedDevelopmentAccount } from "../../server/lib/developmentAccount.js";
import { hubTestEnv } from "../support/hubEnv.js";

const PROTOCOL = "vibe64.preview-identity.command.v1";
const EXCHANGE = { AUTH_DEV_BYPASS_ENABLED: "true", AUTH_DEV_BYPASS_SECRET: "development-account-test-only-secret" };

/**
 * Vibe64's sign-in as the Preview's default identity: tools/preview-identity, one login-as request on stdin. It runs
 * beside the test, never blocking it: the tool calls back into the server this test's own process answers.
 */
async function signInAs(origin, selector) {
  const run = promisify(execFile)(process.execPath, ["tools/preview-identity"], {
    env: { ...process.env, ...EXCHANGE }
  });
  run.child.stdin.end(JSON.stringify({
    protocol: PROTOCOL,
    requestId: "request-1",
    operation: "login-as",
    subject: { kind: "selector", selector },
    target: { href: `${origin}/account`, origin }
  }));
  const { stdout } = await run;
  return JSON.parse(stdout);
}

test("the development test account is refused outside development and test, before the hub is asked", async () => {
  const app = { inject: () => assert.fail("the hub was asked to create the account") };
  for (const APP_ENV of ["staging", "production", "", undefined]) {
    await assert.rejects(seedDevelopmentAccount({ app, env: { APP_ENV } }), {
      message: `The development test account tester@example.com is made only in development and test, never with APP_ENV=${
        APP_ENV || "(unset)"}.`
    });
  }
});

test("the Preview's default identity, tester, is the development account, which Preview signs in as on a fresh database", async (context) => {
  const [first] = JSON.parse(readFileSync(".vibe64/preview-identities.json", "utf8")).identities;
  assert.deepEqual(first, { name: "tester", type: "email", value: DEVELOPMENT_ACCOUNT.email });

  const runtimeEnv = hubTestEnv(EXCHANGE);
  const app = await createServer({ runtimeEnv });
  context.after(() => app.close());
  await app.listen({ host: "127.0.0.1", port: 0 });
  const origin = `http://127.0.0.1:${app.server.address().port}`;

  await seedDevelopmentAccount({ app, env: runtimeEnv });
  assert.deepEqual(await seedDevelopmentAccount({ app, env: runtimeEnv }), { created: false, email: "tester@example.com" });

  const answer = await signInAs(origin, { type: first.type, value: first.value });
  assert.equal(answer.ok, true, JSON.stringify(answer));
  assert.equal(answer.identity.email, "tester@example.com");
  // As a browser keeps cookies: the latest value of each name. The command's signed-out session check first clears the
  // session cookies, so the cleared, empty ones come before the signed-in ones.
  const pairs = answer.setCookie.map((header) => header.split(";", 1)[0]);
  const jar = new Map(pairs.map((pair) => [pair.split("=", 1)[0], pair]));
  const cookie = [...jar.values()].join("; ");
  // The protected page's data: a signed-out request is refused, the tester's is answered, and it is not the owner.
  assert.equal((await app.inject({ method: "GET", url: "/hub/api/account" })).statusCode, 401);
  const account = await app.inject({ method: "GET", url: "/hub/api/account", headers: { cookie } });
  assert.equal(account.statusCode, 200, account.body);
  assert.equal(account.json().account.email, "tester@example.com");
  assert.equal(account.json().isOwner, false);
});
