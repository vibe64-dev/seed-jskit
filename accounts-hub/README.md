# JSKIT Accounts hub

One sign-in for all of your apps. This project is an **accounts hub**: an
OpenID Connect issuer that you own and run on a domain of its own, such as
`accounts.example.com`. Your apps send people here to sign in, the way an app
sends people to "Sign in with Google". People keep one account, one password
and one place to manage them.

- People create an account with email and password, confirm the email (an
  app sign-in waits until they have), reset a forgotten password, and can
  continue with Google once you add your own Google client.
- You, the owner, approve each app that wants to use your accounts, see
  everyone with an account, and follow a Setup checklist.
- Apps connect with two values: the hub's address and a registration token.

This repository has several application branches, including
[accounts](https://github.com/vibe64-dev/seed-jskit/tree/accounts) (an app
with its own local accounts) and `accounts-hub` (this hub).

## Quick start

Install Node.js 26 and Git. Create a MySQL/MariaDB database and an
application user that can create tables in it.

```sh
npm ci
cp .env.example .env
```

Fill in `.env` in this order:

1. The database: `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER`, `DB_PASSWORD`.
2. `OIDC_HUB_OWNER_EMAIL`: your email. That account opens Apps, People and
   Setup once its email is confirmed.
3. `OIDC_HUB_REGISTRATION_TOKEN`: at least 24 random characters, for example
   from `openssl rand -base64 32`. Keep it secret; every app gets the same
   value.

Then:

```sh
npm run db:prepare
npm run develop
```

Open http://localhost:3001, create the account with your owner email and
confirm it. Without an email sender, development writes the confirmation link
to the server log. The page **Setup** then lists what is still missing.

### Settings

| Name | When | Meaning |
|---|---|---|
| `APP_ENV` | always | Where the hub runs: `development` on your computer, `staging` or `production` on a server. `staging` and `production` turn on the production requirements in this table. |
| `NODE_ENV` | production | `production` whenever `APP_ENV` is `staging` or `production`. It only picks optimised builds; `APP_ENV` decides everything else. |
| `APP_PUBLIC_URL` | production | The hub's https address, which is its issuer. Development uses the development server's address. |
| `OIDC_HUB_SECRET` | production | At least 32 random bytes (`openssl rand -base64 48`). Protects cookies and stored signing keys; keep it the same across restarts. Development generates one in `.jskit/oidc-hub/`. |
| `OIDC_HUB_REGISTRATION_TOKEN` | always | Apps present it to register. |
| `OIDC_HUB_OWNER_EMAIL` | always | The owner's email. |
| `OIDC_HUB_DEV_ORIGIN_PATTERNS` | optional | Comma-separated `https://` addresses approved automatically, such as preview addresses: `https://preview-*.example.com`. `*` matches inside one part of the name. Apps on this computer are always approved. |
| `OIDC_HUB_EMAIL_FROM` with `RESEND_API_KEY` or `SMTP_URL` | production | Your own email sender for confirmation and recovery emails. |
| `OIDC_HUB_GOOGLE_CLIENT_ID`, `OIDC_HUB_GOOGLE_CLIENT_SECRET` | optional | Turn on "Continue with Google". Setup shows the redirect address to give Google. |

Keep secrets in your host's secret store, never in this repository. If a
setting is missing or wrong, the hub stops with one sentence naming it.

## Go live

1. Deploy the hub on its own domain (one that no other app shares) and set
   `APP_PUBLIC_URL` to its https address.
2. In your host's secret store, set `OIDC_HUB_SECRET`, the registration token,
   the owner email and an email sender. Vibe64's Deploy generates the secret
   and the token (`genesis/stack.md`, Deployment); reveal the token under
   **Production Env** to give it to your apps. Set `OIDC_HUB_DEV_ORIGIN_PATTERNS` here
   too: your apps' development previews sign in through this deployed hub.
3. Open **Setup**, confirm the domain, send a test email, and follow anything
   still marked.

## Connect an app

1. In the app, install `@jskit-ai/auth-provider-oidc-core` and follow its
   `auth/oidc-sign-in` pattern.
2. Give the app `AUTH_OIDC_ISSUER` (the hub's `APP_PUBLIC_URL`) and
   `AUTH_OIDC_REGISTRATION_TOKEN` (the hub's `OIDC_HUB_REGISTRATION_TOKEN`).
3. Sign in once from the app. An app on this computer, or on an address that
   matches `OIDC_HUB_DEV_ORIGIN_PATTERNS`, works straight away.
4. After the app is deployed, open the hub's **Apps** page and approve it at
   its full address. Until then its visitors see that the app is waiting for
   approval. Check the address, not the name: an app chooses its own name.

## Commands

```sh
npm run hub:keys:rotate                            # new signing key; the old one keeps working for two hours
npm run hub:import -- --in accounts.jsonl          # dry run: prints counts only
npm run hub:import -- --in accounts.jsonl --apply  # imports
```

`hub:import` reads the JSON Lines written by `jskit-oidc-sign-in
export-local-accounts` from an app that had JSKIT local accounts. Each person
keeps their account id and password; their email starts unconfirmed, and they
confirm it once at their first app sign-in. Rows that
clash with a different hub account are refused and listed.

## Preview sign-in

`tools/preview-identity` and the Stack's `#### Preview identity` block let an
editor's Preview sign in as an existing hub account you name. A new project
signs in from the first Preview: `npm run develop` makes the development test
account `tester@example.com` (`server/lib/developmentAccount.js`), an ordinary
person and never the owner, on its database when it is missing, and
`.vibe64/preview-identities.json` names it `tester`, the default identity. It is
made only with `APP_ENV` `development` or `test`, refused with any other, and has
a random password nobody keeps. The exchange works only
when the host supplies `AUTH_DEV_BYPASS_ENABLED` and `AUTH_DEV_BYPASS_SECRET`
for that run, from this computer, and never in production. Test Preview
declares none: each of its hubs starts on a fresh copy of the browser-test
database, which holds no accounts, and the browser tests create their own.

## Use through Genesis

Install `genesis-compiler` and `genesis-stack`, run `genesis init` in an empty
Git repository, then choose `official:jskit/accounts-hub` with `genesis
templates apply`. The starter owns its dependencies and the setup, output and
verification commands in `genesis/stack.md`. Choosing it adds source; it does
not create a database, a domain or an email sender, and never invents secret
values. See [starting the hub](docs/colleague-usage/starting-app.md).

The Stack's memory estimates are initial development planning hints, not
measured requirements. They exclude the separately provided database server.

## Check changes

```sh
npm run verify
npm exec --no -- playwright install chromium
npm run test:e2e
```

`npm run verify` runs `jskit check` and `jskit check m3`, JSKIT's Material 3
check, so it fails on a raw colour, an MDI icon, an outlined card or a theme
without a dark scheme as well.

Server and browser tests use JSKIT's test harness. `npm test` runs
`jskit test --databases`: each test file running at once gets its own copy of
`TEST_DB_NAME`, restored from a snapshot of the migrations' schema, so they
never touch the development database in `DB_NAME`. Name a database test
`<name>.integration.test.js`: `npm test` runs only test files whose names end
in `.test.js`.
Browser tests build the production frontend once, reused while its sources are
unchanged, and start one hub per Playwright worker, each with its own address
and its own copy of `BROWSER_TEST_DB_NAME` (`<name>`, `<name>_1`, ...) restored
by `tests/browser/workers.js`, and a fixed test-only hub secret; the hub refuses
keys made with another one. Grant the database user the test databases and
their numbered copies (`accounts_hub_%`). In Vibe64 the same suite runs on the
Stack's Test Preview target, `test-app`, which serves those hubs through `jskit
browser-test-server`: `vibe64-helper playwright --target test-app npm-run
test:e2e`.
`tests/server/hub-persistence.integration.test.js` checks that an account and
its password survive a restart.

## Keep dependencies current

`npm ci` installs the reviewed versions in `package-lock.json`. To move all
JSKIT dependencies to the latest coordinated release, run `npm run
jskit:update`, then `npm run jskit:check`. Review other dependencies with `npm
outdated`, update them deliberately, and commit both the manifests and
lockfile after checking the hub.
