import { expect, type Page } from "@playwright/test";

// Outside production the confirmation screen shows the code from the email under its code field
// ("Development: the code is XXXXXXXX."), and its eighth character confirms (@jskit-ai/auth-web's DefaultLoginView).
const DEV_CODE_HINT = /^Development: the code is ([0-9A-Z]{8})\.$/u;

/** The code field of the screen that waits for a new account's email address to be confirmed. */
export function confirmationCodeField(page: Page) {
  return page.getByTestId("auth-confirmation-code");
}

/** Confirms the address a registration waits for, typing the code the screen shows outside production. */
export async function confirmEmail(page: Page) {
  const field = confirmationCodeField(page);
  const hint = field.getByText(DEV_CODE_HINT);
  await expect(hint).toBeVisible();
  const code = DEV_CODE_HINT.exec((await hint.textContent())?.trim() ?? "")?.[1];
  expect(code, "the confirmation screen shows no development code").toBeTruthy();
  await field.getByRole("textbox").fill(code!);
}
