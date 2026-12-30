import { randomUUID } from "node:crypto";
import { expect, test, type Page } from "@playwright/test";
import { confirmEmail } from "./confirmEmail.ts";

// What the shell draws again, part by part, as a person resizes the window, within one size class and into another:
// the layout (the shell's ShellLayout), its app bar, drawer and main area, and the page. src/components/ShellLayout.vue
// mounted the layout through a render function, h(PackageShellLayout, attrs, slots), and Vue treats the slots of a
// component mounted that way as dynamic, so every render of the layout redrew its app bar, drawer and main area though
// it gave them nothing new; mounted from a template, the layout's slots are stable (@jskit-ai/shell-web's
// test/layoutRenders.browser.test.js). The starter has no navigation, so no drawer to open: a new size class is what
// the layout draws without giving the main area anything new. The test server runs the production build, which reports
// nothing to Vue's devtools hook, so the page wraps each mounted component's render function (each call draws the
// component again) and, for the app bar, the drawer and the main area, the update their parent asks for. Each step logs
// its counts.
const COMPACT = Object.freeze({ width: 390, height: 844 });
// Widths within one size class each (compact below 600, medium below 840, expanded below 1200, large from 1200).
const WITHIN = Object.freeze({
  compact: [400, 410, 420],
  medium: [700, 710, 720],
  expanded: [1000, 1010, 1020],
  large: [1300, 1320, 1340]
});
// One width in each size class past compact, in turn from compact.
const INTO = Object.freeze({ medium: 700, expanded: 1000, large: 1300 });
const PARTS = Object.freeze({
  layout: "ShellLayout",
  appBar: "VAppBar#jskit-shell-app-bar",
  drawer: "VNavigationDrawer#jskit-shell-drawer",
  main: "VMain",
  page: "page"
});
const FROM_PARENT = Object.freeze([PARTS.appBar, PARTS.drawer, PARTS.main]);

type Counts = Record<string, number>;

/**
 * Runs in the page: returns the renders counted since its last call, by component, and wraps every component mounted
 * since then. Each call of a component's render function draws it again. For the parts in `fromParent` it also counts,
 * as "<part> from its parent", the updates their parent asks for: Vue's parent updates a child only when it gives the
 * child something new, or when the child's slots are dynamic. The page is the component the shell's RouterView draws.
 */
function takeRenders(fromParent: readonly string[]): Counts {
  type VNode = { component?: Instance | null; suspense?: { activeBranch: VNode | null } | null; children?: unknown };
  type Instance = {
    type: { name?: string; __name?: string };
    attrs?: Record<string, unknown>;
    parent: Instance | null;
    subTree: VNode | null;
    render?: (...args: unknown[]) => unknown;
    update: () => unknown;
  };
  const holder = window as unknown as { __shellRedraws?: { counts: Counts; wrapped: WeakSet<Instance> } };
  const state = (holder.__shellRedraws ??= { counts: {}, wrapped: new WeakSet() });
  const taken = state.counts;
  state.counts = {};
  const add = (key: string) => {
    state.counts[key] = (state.counts[key] ?? 0) + 1;
  };
  const nameOf = (instance: Instance | null | undefined) => instance?.type.name || instance?.type.__name || "";
  const within = (instance: Instance, name: string) => {
    for (let parent = instance.parent; parent; parent = parent.parent) {
      if (nameOf(parent) === name) return true;
    }
    return false;
  };
  const label = (instance: Instance) => {
    const name = nameOf(instance);
    // The app's own src/components/ShellLayout.vue is named ShellLayout too; it draws the shell's.
    if (name === "ShellLayout" && nameOf(instance.subTree?.component) === "ShellLayout") return "ShellLayout (app)";
    if (nameOf(instance.parent) === "RouterView" && within(instance, "ShellLayout")) return "page";
    const testId = instance.attrs?.["data-testid"];
    return typeof testId === "string" ? `${name}#${testId}` : name || "anonymous";
  };
  const wrap = (instance: Instance) => {
    if (state.wrapped.has(instance)) return;
    state.wrapped.add(instance);
    const name = label(instance);
    const render = instance.render;
    if (typeof render === "function") {
      instance.render = function (this: unknown, ...args: unknown[]) {
        add(name);
        return render.apply(this, args);
      };
    }
    if (fromParent.includes(name)) {
      const update = instance.update;
      instance.update = () => {
        add(`${name} from its parent`);
        return update();
      };
    }
  };
  const walk = (vnode: VNode | null | undefined) => {
    if (!vnode || typeof vnode !== "object") return;
    if (vnode.component) {
      wrap(vnode.component);
      walk(vnode.component.subTree);
    } else if (vnode.suspense) {
      walk(vnode.suspense.activeBranch);
    } else if (Array.isArray(vnode.children)) {
      for (const child of vnode.children) walk(child as VNode);
    }
  };
  walk((document.querySelector("[data-v-app]") as unknown as { _vnode?: VNode } | null)?._vnode);
  return taken;
}

const renders = (page: Page) => page.evaluate(takeRenders, FROM_PARENT);

async function settle(page: Page) {
  await page.waitForFunction(() => document.getAnimations().every((animation) => animation.playState !== "running"));
  await page.evaluate(() => new Promise<void>((resolve) => {
    let remaining = 5;
    const step = () => (--remaining <= 0 ? resolve() : requestAnimationFrame(step));
    requestAnimationFrame(step);
  }));
}

/** The parts drawn again, and the updates the layout asked of its app bar, drawer and main area, each counted once or more. */
function partsDrawn(counts: Counts) {
  const keys = [...Object.values(PARTS), ...FROM_PARENT.map((part) => `${part} from its parent`)];
  return Object.fromEntries(keys.map((key) => [key, counts[key] ?? 0]).filter(([, count]) => Number(count) > 0));
}

/** /home, as a new account reaches it: registered, its address confirmed, the shell settled at a phone's width. */
async function openHome(page: Page) {
  const email = `redraws-${randomUUID()}@example.test`;
  const password = "Starter-browser-test-2026!";
  await page.goto("/home");
  await expect(page).toHaveURL(/\/auth\/login/u);
  await page.getByTestId("auth-mode-register").click();
  await page.getByLabel("Email", { exact: true }).fill(email);
  await page.getByLabel("Password", { exact: true }).fill(password);
  await page.getByLabel("Confirm password", { exact: true }).fill(password);
  await page.getByTestId("auth-submit").click();
  // Registering waits for the email address to be confirmed; outside production the page shows the code.
  await confirmEmail(page);
  await expect(page).toHaveURL(/\/home/u);
  await page.setViewportSize(COMPACT);
  await expect(page.getByRole("link", { name: "Manage account" })).toBeVisible();
  await page.waitForFunction(() => document.querySelector("[data-shell-page]") &&
    !document.querySelector(".shell-layout--waiting, .shell-layout--placing"));
  await settle(page);
  console.log(`settle: ${JSON.stringify(await renders(page))}`);
}

test("a resize within one size class redraws neither the layout, its app bar, drawer or main area, nor the page", async ({ page }) => {
  await openHome(page);
  const drawn: Record<string, Counts> = {};
  for (const [sizeClass, widths] of Object.entries(WITHIN)) {
    await page.setViewportSize({ ...COMPACT, width: widths[0] - 5 });
    await settle(page);
    await renders(page);
    for (const width of widths) {
      await page.setViewportSize({ ...COMPACT, width });
      await settle(page);
    }
    const counts = await renders(page);
    console.log(`resize within ${sizeClass}: ${JSON.stringify(counts)}`);
    drawn[sizeClass] = partsDrawn(counts);
  }
  expect(drawn, "a resize within a size class drew these parts again").toEqual({
    compact: {},
    medium: {},
    expanded: {},
    large: {}
  });
});

test("a resize into another size class redraws the main area only by itself, never through the layout, nor the page", async ({ page }) => {
  await openHome(page);
  const crossed: Record<string, Counts> = {};
  for (const [sizeClass, width] of Object.entries(INTO)) {
    await page.setViewportSize({ ...COMPACT, width });
    await settle(page);
    const counts = await renders(page);
    console.log(`into ${sizeClass}: ${JSON.stringify(counts)}`);
    expect(counts[PARTS.layout] ?? 0, `the layout did not draw the ${sizeClass} size class`).toBeGreaterThan(0);
    // The layout gives its app bar the new size class; it gives the main area nothing new, which redraws itself as
    // Vuetify's layout changes.
    crossed[sizeClass] = { main: counts[`${PARTS.main} from its parent`] ?? 0, page: counts[PARTS.page] ?? 0 };
  }
  expect(crossed, "a resize into another size class made the layout redraw the main area, or ran the page again").toEqual({
    medium: { main: 0, page: 0 },
    expanded: { main: 0, page: 0 },
    large: { main: 0, page: 0 }
  });
});
