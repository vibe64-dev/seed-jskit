import { randomBytes } from "node:crypto";

// The account a new project's Preview and its browser camera sign in as from the first day: the `tester` of
// .vibe64/preview-identities.json, which names it by this email. It is an ordinary person on the hub, never its owner
// (OIDC_HUB_OWNER_EMAIL), so it opens Account and none of the owner's pages. Nobody signs in as it with a password (it
// gets a random one nobody keeps); Preview signs in through the development login-as exchange of
// tools/preview-identity, which stays off unless Vibe64 gives that run its enable flag and secret.
const DEVELOPMENT_ACCOUNT = Object.freeze({ email: "tester@example.com", displayName: "Tester" });
const SEEDED_ENVIRONMENTS = Object.freeze(["development", "test"]);

/**
 * Sends one request into the hub as its own pages do (the `x-hub-request` header every state-changing call needs).
 * @param {import("fastify").FastifyInstance} app
 * @param {string} url
 * @param {object} body
 * @param {string} [cookie]
 */
async function hubRequest(app, url, body, cookie = "") {
  const response = await app.inject({
    method: "POST",
    url,
    headers: { "x-hub-request": "1", "content-type": "application/json", ...(cookie ? { cookie } : {}) },
    payload: JSON.stringify(body)
  });
  return { status: response.statusCode, body: response.body ? response.json() : null, cookies: response.cookies };
}

/**
 * Creates DEVELOPMENT_ACCOUNT through the hub's own account creation, unless it exists: development and test only,
 * and refused with any other APP_ENV, staging and production included, before the hub is asked anything.
 * @param {{ app: import("fastify").FastifyInstance, env: Record<string, string | undefined> }} input the started hub
 *   and its environment
 * @returns {Promise<{ created: boolean, email: string }>}
 */
async function seedDevelopmentAccount({ app, env }) {
  const appEnv = String(env.APP_ENV ?? "").trim();
  if (!SEEDED_ENVIRONMENTS.includes(appEnv)) {
    throw new Error(
      `The development test account ${DEVELOPMENT_ACCOUNT.email} is made only in development and test, ` +
        `never with APP_ENV=${appEnv || "(unset)"}.`
    );
  }
  const { email, displayName } = DEVELOPMENT_ACCOUNT;
  const password = randomBytes(24).toString("base64url");
  const created = await hubRequest(app, "/hub/api/accounts", { email, password, displayName });
  if (created.status === 409 && created.body?.error === "email_taken") return { created: false, email };
  if (created.status !== 200) {
    throw new Error(`Creating it answered ${created.status}: ${created.body?.message || JSON.stringify(created.body)}`);
  }
  // Creating an account signs it in; this request's session is ended, as a person's sign-out would.
  const cookie = created.cookies.map(({ name, value }) => `${name}=${value}`).join("; ");
  if (cookie) await hubRequest(app, "/hub/api/sign-out", {}, cookie);
  return { created: true, email };
}

export { DEVELOPMENT_ACCOUNT, seedDevelopmentAccount };
