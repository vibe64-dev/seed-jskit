# Stack

## Stack packages
- `genesis-stack`

## Components
- `nodejs`
- `jskit`
- `mysql`
- `jskit-mysql`

## Resources

```json genesis-resource
{
  "id": "database",
  "kind": "mysql",
  "environmentAlternatives": [
    {
      "bindings": {
        "database": "DB_NAME",
        "host": "DB_HOST",
        "password": "DB_PASSWORD",
        "port": "DB_PORT",
        "username": "DB_USER"
      },
      "allowEmpty": [
        "password"
      ],
      "preferred": true
    },
    {
      "bindings": {
        "url": "DATABASE_URL"
      }
    }
  ],
  "optionalBindings": {
    "testDatabase": "TEST_DB_NAME",
    "browserTestDatabase": "BROWSER_TEST_DB_NAME"
  }
}
```

## Environment defaults

- Default `DB_CLIENT`: `mysql2`

## Environment files

- Dotenv `.env`

## Verification

- Verify `jskit check`: `npm` `run` `jskit:check`
- Verify `lint`: `npm` `run` `lint`
- Verify `node tests`: `npm` `test`
- Verify `client tests`: `npm` `run` `test:client`
- Verify `browser tests on the production build`: `npm` `run` `test:e2e`
- Verify `migration history`: `node_modules/.bin/jskit` `migration-history`

## Test files

- Files of `node tests` matching `tests/server/**/*.test.js`: `npm` `test` `--`
- Files of `client tests` matching `tests/client/**/*.vitest.js`: `npm` `exec` `--no` `--` `vitest` `run`
- Files of `browser tests on the production build` matching `tests/e2e/**/*.spec.ts`: `npm` `run` `test:e2e` `--`
- Lint of `lint`: `npm` `exec` `--no` `--` `eslint`

## Connected development

- Default package type: `npm`

## Deployment

- Runtimes: `nodejs`
- Recreate on restore: `node_modules`
- Generated secrets: `AUTH_LOCAL_SESSION_SECRET`
- Setup code: `AUTH_LOCAL_SETUP_CODE`
- Ready when: `GET` `/api/health` returns `200`
- Prepare `Install dependencies`: `npm` `ci` `--include=dev`
- Build `Build`: `npm` `run` `build`
- Migrate `Migrate database`: `npm` `run` `db:migrate`
- Serve `Start`: `npm` `start`

## Outputs

### Target `app`: Run app

- Default.
- Mode: `interactive`
- Runtimes: `nodejs`
- Run `Develop`: `npm` `run` `develop`

#### Presentation

- Kind: `web`
- Preferred port: `3001`
- URL path: `/`
- Ready when: `GET` `/api/health` returns `200`

#### Preview identity

- Command: `tools/preview-identity`
- Protocol: `vibe64.preview-identity.command.v1`
- Identity types: `email` `user-id`
- Enabled environment: `AUTH_DEV_BYPASS_ENABLED`
- Secret environment: `AUTH_DEV_BYPASS_SECRET`
- Runtimes: `nodejs`

### Target `test-app`: Test Preview

- Mode: `interactive`
- Data: `test`
- Runtimes: `nodejs`
- Run `Serve on the test database`: `node_modules/.bin/jskit` `browser-test-server` `{host}` `{port}` `{workers}`

#### Presentation

- Kind: `web`
- URL path: `/`
- Ready when: `GET` `/api/health` returns `200`

## Resource estimates

### Output `app`

- Startup typical MiB: `1024`
- Startup high MiB: `1536`
- Running typical MiB: `768`
- Running high MiB: `1536`

### Output `test-app`

- Startup typical MiB: `768`
- Startup high MiB: `960`
- Running typical MiB: `384`
- Running high MiB: `512`

### Workspace setup

- Typical MiB: `1024`
- High MiB: `1536`

## UI discovery

### Discovery `home-pages`: Home pages

- Adapter: `jskit`
- Surface: `home`
- Mode: `filesystem`
- Page root: `src/pages/home`
- Registration: `vite.config.mjs`
- Component root: `src/components`
- Component root: `packages`

### Discovery `auth-pages`: Auth pages

- Adapter: `jskit`
- Surface: `auth`
- Mode: `filesystem`
- Page root: `src/pages/auth`
- Registration: `vite.config.mjs`
- Component root: `src/components`
- Component root: `packages`

### Discovery `account-pages`: Account pages

- Adapter: `jskit`
- Surface: `account`
- Mode: `filesystem`
- Page root: `src/pages/account`
- Registration: `vite.config.mjs`
- Component root: `src/components`
- Component root: `packages`

## Workspace setup

- Prepare `Install dependencies` from `package.json` `package-lock.json` `packages/*/package.json` with `nodejs` when `package.json` exists: `npm` `ci`
- Prepare `Prepare database` with `nodejs` when `package.json` exists: `npm` `run` `db:prepare`
