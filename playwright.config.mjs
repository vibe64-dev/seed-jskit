import { defineConfig } from "@playwright/test";
import { browserTestConfig } from "@jskit-ai/jskit-catalog/browser-tests";

// The browser tests register apps and name the owner with the same values the servers use.
process.env.OIDC_HUB_REGISTRATION_TOKEN ||= "playwright-only-registration-token-0123";
process.env.OIDC_HUB_OWNER_EMAIL ||= "owner@example.test";

// Each Playwright worker gets its own server on the production build and its own copy of BROWSER_TEST_DB_NAME, with
// the server's own address as APP_PUBLIC_URL (tests/browser/workers.js); with PLAYWRIGHT_BASE_URL, the managed target.
export default defineConfig(browserTestConfig({
  testDir: "./tests/e2e",
  prepare: "tests/browser/workers.js",
  env: {
    OIDC_HUB_SECRET: "playwright-only-hub-secret-0123456789abcdef0123",
    OIDC_HUB_REGISTRATION_TOKEN: process.env.OIDC_HUB_REGISTRATION_TOKEN,
    OIDC_HUB_OWNER_EMAIL: process.env.OIDC_HUB_OWNER_EMAIL,
    DB_CLIENT: "mysql2",
    NODE_ENV: "test"
  }
}));
