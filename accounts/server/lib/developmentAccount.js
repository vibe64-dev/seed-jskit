import { randomBytes } from "node:crypto";

// The account a new project's Preview and its browser camera sign in as from the first day: the `tester` of
// .vibe64/preview-identities.json, which names it by this email. Nobody signs in as it with a password (it gets a
// random one nobody keeps); Preview signs in through the development login-as exchange of tools/preview-identity,
// which stays off unless Vibe64 gives that run its enable flag and secret.
// Its display name is the one registration gives an email, `tester`.
const DEVELOPMENT_ACCOUNT = Object.freeze({ email: "tester@example.com" });
const SEEDED_ENVIRONMENTS = Object.freeze(["development", "test"]);

/**
 * Keeps the cookies and CSRF token between requests injected into the app, as a browser would.
 * @param {import("fastify").FastifyInstance} app
 */
function injectedSession(app) {
  const cookies = new Map();
  let csrfToken = "";
  return async function request(method, url, payload) {
    const response = await app.inject({
      method,
      url,
      payload,
      headers: {
        ...(payload ? { "content-type": "application/json" } : {}),
        cookie: [...cookies].map(([name, value]) => `${name}=${value}`).join("; "),
        ...(csrfToken ? { "x-csrf-token": csrfToken } : {})
      }
    });
    for (const cookie of response.cookies) cookies.set(cookie.name, cookie.value);
    const body = response.body ? response.json() : null;
    if (body?.csrfToken) csrfToken = body.csrfToken;
    return { status: response.statusCode, body };
  };
}

function refusedAnswer(step, { status, body }) {
  return new Error(`${step} answered ${status}: ${body?.error || body?.message || JSON.stringify(body)}`);
}

/**
 * Creates DEVELOPMENT_ACCOUNT through the app's own registration, unless it exists: development and test only, and
 * refused with any other APP_ENV, staging and production included, before the app is asked anything.
 * @param {{ app: import("fastify").FastifyInstance, env: Record<string, string | undefined> }} input the started app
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
  const { email } = DEVELOPMENT_ACCOUNT;
  const exists = { created: false, email };
  const request = injectedSession(app);
  await request("GET", "/api/session");
  const password = randomBytes(24).toString("base64url");
  const registered = await request("POST", "/api/register", { email, password });
  if (registered.status === 409) return exists;
  if (registered.status !== 200 && registered.status !== 201) throw refusedAnswer("Registering it", registered);
  if (registered.body?.requiresEmailConfirmation === true) {
    // Outside production the answer carries the confirmation link, as the sign-in page shows it.
    const token = new URL(registered.body.confirmationUrl).searchParams.get("confirmation_token");
    const confirmed = await request("POST", "/api/register/confirm", { token, password });
    if (confirmed.status === 409) return exists;
    if (confirmed.status !== 200) throw refusedAnswer("Confirming it", confirmed);
  }
  await request("POST", "/api/logout", {});
  return { created: true, email };
}

export { DEVELOPMENT_ACCOUNT, seedDevelopmentAccount };
