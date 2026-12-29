# JSKIT Accounts starter

An adaptive Fastify/Vue application with local sign-up, login, account settings, and MySQL persistence. Home and account settings require login.

This repository has two application branches:

- [public](https://github.com/vibe64-dev/seed-jskit/tree/public): public app.
- [accounts](https://github.com/vibe64-dev/seed-jskit/tree/accounts): accounts and database.

## Run locally

Install Node.js 26 and Git. Create a MySQL/MariaDB database and an application user with permission to migrate its tables.

```sh
npm ci
cp .env.example .env
```

Edit `.env` with your own database connection. Generate a fresh session secret with `node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"` and set `AUTH_LOCAL_SESSION_SECRET`. Keep `.env` private. Then run:

```sh
npm run db:prepare
npm run develop
```

Open http://localhost:3001. `npm run build` followed by `npm start` serves a production build. `PORT` chooses the port. Password recovery needs a separately configured delivery service.

A new account confirms its email address first; in development the sign-in page shows the confirmation link. The
starter installs no email sender, so a production server (`NODE_ENV=production`) creates accounts without
confirmation unless `AUTH_LOCAL_EMAIL_CONFIRMATION` is set: set it to `true` once an email sender is installed.

## Use through Genesis or Vibe64

See [starting the app and recovering a failed import](docs/colleague-usage/starting-app.md).

Install `genesis-compiler` and `genesis-stack`, run `genesis init` in an empty Git repository, then choose `official:jskit/accounts` with `genesis templates apply`. Vibe64 offers the same starter in the Preview pane. Genesis preserves the destination's history and authored project context; ordinary Git commits or Vibe64 Save keep your new source.

The starter owns its dependencies and the setup, output, and verification
commands in `genesis/stack.md`. Genesis describes those requirements; Vibe64
runs the declared operations. Choosing a starter adds source to the session;
it does not create external services or invent connection values.

For standalone Vibe64, supply your existing MySQL/MariaDB connection through
Dashboard → Env: `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER`, and `DB_PASSWORD`
(or the application's supported `DATABASE_URL`). Also set a fresh
`AUTH_LOCAL_SESSION_SECRET` using the generation command above. These values
belong to your environment, not the starter's source. A managed host may supply
the resources it owns; do not copy its credentials into this repository.

When Vibe64 deploys the app, it generates the production `AUTH_LOCAL_SESSION_SECRET`
and the first account's setup code (`genesis/stack.md`, Deployment). On an empty
production database the first registration asks for that code, which Deploy shows
only to the project owner.

Return to the project and recheck setup. The declared workspace preparation
installs dependencies and applies migrations before the web output starts.
Preparation failures remain actionable; choosing a starter alone does not
prove that its external services are available.

Preview login is included: `tools/preview-identity` and the Stack's
`#### Preview identity` block let Vibe64's Preview sign its browser in as an
existing account you name in its Preview identity menu. A new project signs in
from the first Preview: `npm run develop` makes the development test account
`tester@example.com` (`server/lib/developmentAccount.js`) on its database when
it is missing, and `.vibe64/preview-identities.json` names it `tester`, the
default identity. It is made only with `APP_ENV` `development` or `test`, and
refused with any other, staging and production included; it has a random
password nobody keeps, so only the Preview's exchange signs in as it. Name your
own accounts in the menu after registering them. The exchange stays disabled unless the
host supplies `AUTH_DEV_BYPASS_ENABLED` and `AUTH_DEV_BYPASS_SECRET` for that
run, so it is inert in production and when you run the app yourself. Test
Preview declares no Preview identity: each of its servers starts on a fresh
copy of the browser-test database, which holds no accounts, and the browser
tests register their own.

The Stack's memory estimates are initial development planning hints for the
Node application and workspace setup, not measured requirements or memory limits.
They exclude the separately provided database server.

## Check changes

```sh
npm run verify
npm exec --no -- playwright install chromium
npm run test:e2e
```

`npm run verify` runs `jskit check` and `jskit check m3`, JSKIT's Material 3 check, so it fails on
a raw colour, an MDI icon, an outlined card or a theme without a dark scheme as well.

Browser tests use the database server you provide. `BROWSER_TEST_DB_NAME` names their database, distinct from
`DB_NAME` and `TEST_DB_NAME`. They build the production frontend once, reused while its sources are unchanged, and
start one server per Playwright worker within the machine's test budget, each on its own copy of that database
(`<name>`, `<name>_1`, ...) restored from a snapshot of the migrations' schema (`tests/browser/workers.js`); every
run ends with its 10 slowest tests. Grant the database user the test databases and their numbered copies
(`account_app_%`). In Vibe64 the same suite runs on the Stack's Test Preview target, `test-app`, which serves
those servers through `jskit browser-test-server`: `vibe64-helper playwright --target test-app npm-run test:e2e`.

### Database integration check

`npm test` runs `jskit test --databases`: each test file gets its own copy of
`TEST_DB_NAME`, restored from a snapshot of the migrations' schema, as both
`DB_NAME` and `TEST_DB_NAME`, with the connection in `.env`; set a
`TEST_DB_NAME` distinct from `DB_NAME`. Among them,
`tests/server/account-persistence.integration.test.js` verifies its database,
prepares it twice, and tests registration, profile updates, login after a
server restart, rejected anonymous reads, and separate account profiles through
the real server. Name a new database test `<name>.integration.test.js`:
`npm test` runs only test files whose names end in `.test.js`.

The starter follows the published JSKIT shell foundation and package-owned
source patterns. It contains no installed dependencies or generated account
credentials. Add capabilities through JSKIT public APIs.

## Keep dependencies current

`npm ci` installs the reviewed versions in `package-lock.json`. To move all
root and workspace JSKIT dependencies to the latest coordinated release, run
`npm run jskit:update`, then `npm run jskit:check`. Review `npm outdated` for
other dependencies, update their declarations deliberately, and commit both
the manifests and lockfile after checking the application.

Pinia 4 and its required `@vue/devtools-api` peer are declared together.
Keep them compatible with the coordinated JSKIT shell and authentication
packages; do not bypass peer conflicts with npm overrides or force flags.

Dependency updates do not refresh copied application source. Compare changed
framework patterns with the application's bootstrap, routes, and tests when
upgrading. Check server and client behavior, production builds, and browser
navigation before publishing either starter branch.
