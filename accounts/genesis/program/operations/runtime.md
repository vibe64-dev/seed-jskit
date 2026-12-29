# Runtime readiness and database preparation

This boundary supplies the operational entrypoints needed to prepare and run
the application.

## Sources

- `package.json`
- `scripts/prepare-database.js`
- `knexfile.js`
- Main: `server.js`
- `bin/develop.js`
- `server/lib/runtimeEnv.js`
- `server/lib/developmentAccount.js`
- `.vibe64/preview-identities.json`
- `tests/server/development-account.integration.test.js`

## Public contract

Database preparation applies every pending application and installed-package
migration using the configured MySQL connection. The application starts on
port 3001 by default, serves the browser application, and exposes a health
response for readiness checks: `/api/health` answers `200` while the database
answers `select 1` within two seconds, and `503` otherwise. Missing or invalid database configuration stops
startup or preparation with an error instead of guessing credentials.

`npm run develop`, Preview's run, first makes the development test account
`tester@example.com` on its database when it is missing, through the app's own
registration and confirmation; `.vibe64/preview-identities.json` names it
`tester`, Preview's default identity, so a new project's Preview signs in from
the start through `tools/preview-identity`. It is made only with `APP_ENV`
`development` or `test` and refused with any other, before the app is asked; a
failure is reported and the Preview still starts, signed out.
