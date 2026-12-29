# Runtime readiness and database preparation

Supplies the operational entrypoints needed to prepare and run the hub.

## Sources

- `package.json`
- `scripts/prepare-database.js`
- `knexfile.js`
- Main: `server.js`
- `bin/develop.js`
- `server/lib/runtimeEnv.js`
- `tools/preview-identity`
- `server/lib/developmentAccount.js`
- `.vibe64/preview-identities.json`
- `tests/server/smoke.integration.test.js`
- `tests/server/development-account.integration.test.js`

## Public contract

Database preparation applies every pending migration, including the hub's
tables. The hub starts on port 3001 by default, serves its pages, the OpenID
Connect endpoints under `/.well-known` and `/oidc`, and its API under `/hub`,
and answers `/api/health`: `200` while the database answers `select 1` within
two seconds, and `503` otherwise. A missing or invalid hub setting stops startup with
one sentence naming the variable to fix. In development the hub's address
defaults to the development server's address.

`npm run hub:keys:rotate` makes a new signing key. `npm run hub:import -- --in
<file> [--apply]` imports JSKIT local accounts with their passwords; without
`--apply` it only reports counts. `tools/preview-identity` lets a development
preview sign in as an existing account when the host enables it. `npm run
develop` first makes the development test account `tester@example.com` when it
is missing, through the hub's own account creation, an ordinary person and never
the owner; `.vibe64/preview-identities.json` names it `tester`, Preview's
default identity. It is made only with `APP_ENV` `development` or `test` and
refused with any other, before the hub is asked; a failure is reported and the
Preview still starts.
