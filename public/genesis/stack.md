# Stack

## Stack packages
- `genesis-stack`

## Components
- `nodejs`
- `jskit`

## Environment files

- Dotenv `.env`

## Verification

- Verify `jskit check`: `npm` `run` `jskit:check`
- Verify `lint`: `npm` `run` `lint`
- Verify `node tests`: `npm` `test`
- Verify `client tests`: `npm` `run` `test:client`
- Verify `browser tests on the production build`: `npm` `run` `test:e2e`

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
- Ready when: `GET` `/api/health` returns `200`
- Prepare `Install dependencies`: `npm` `ci`
- Build `Build`: `npm` `run` `build`
- Serve `Start`: `npm` `start`

## Outputs

### Target `app`: Run app

- Default.
- Mode: `interactive`
- Runtimes: `nodejs`
- Run `Develop`: `npm` `run` `develop`

#### Presentation

- Kind: `web`
- Preferred port: `3000`
- URL path: `/`
- Ready when: `GET` `/api/health` returns `200`

### Target `test-app`: Test Preview

- Mode: `interactive`
- Data: `test`
- Runtimes: `nodejs`
- Run `Serve the production build`: `node_modules/.bin/jskit` `browser-test-server` `{host}` `{port}` `{workers}`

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

- Startup typical MiB: `704`
- Startup high MiB: `832`
- Running typical MiB: `320`
- Running high MiB: `384`

### Workspace setup

- Typical MiB: `1024`
- High MiB: `1536`

## UI discovery

### Discovery `vue-pages`: Application pages

- Adapter: `jskit`
- Surface: `home`
- Mode: `filesystem`
- Page root: `src/pages`
- Registration: `vite.config.mjs`
- Component root: `src/components`
- Component root: `packages`

## Workspace setup

- Prepare `Install dependencies` from `package.json` `package-lock.json` `packages/*/package.json` with `nodejs` when `package.json` exists: `npm` `ci`
