import { expect, test, type Page } from "@playwright/test";

// What the shell draws again, part by part, as a person resizes the window within one size class and opens the
// drawer: the layout (the shell's ShellLayout), its app bar, drawer and main area, and the page. src/components/
// ShellLayout.vue mounted the layout through a render function, h(PackageShellLayout, attrs, slots), and Vue treats the
// slots of a component mounted that way as dynamic, so every render of the layout redrew its app bar, drawer and main
// area though it gave them nothing new; mounted from a template, the layout's slots are stable (@jskit-ai/shell-web's
// test/layoutRenders.browser.test.js). The test server runs the production build, which reports nothing to Vue's
// devtools hook, so the page wraps each mounted component's render function (each call draws the component again) and,
// for the app bar, the drawer and the main area, the update their parent asks for. Each step logs its counts.
const COMPACT = Object.freeze({ width: 390, height: 844 });
const MEDIUM = Object.freeze({ width: 768, height: 1024 });
// Widths within one size class each (compact below 600, medium below 840, expanded below 1200, large from 1200).
const WITHIN = Object.freeze({
  compact: [400, 410, 420],
  medium: [700, 710, 720],
  expanded: [1000, 1010, 1020],
  large: [1300, 1320, 1340]
});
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

async function openHome(page: Page) {
  await page.setViewportSize(COMPACT);
  await page.goto("/home");
  await expect(page.getByText("Service health", { exact: true })).toBeVisible();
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

test("opening the drawer redraws neither the app bar nor the main area through the layout, nor the page", async ({ page }) => {
  await openHome(page);
  await page.setViewportSize(MEDIUM);
  await settle(page);
  console.log(`to medium: ${JSON.stringify(await renders(page))}`);
  await page.getByTestId("jskit-shell-nav-toggle").filter({ visible: true }).click();
  await expect(page.locator("[data-testid='jskit-shell-drawer'].v-navigation-drawer--active")).toBeVisible();
  await settle(page);
  const opened = await renders(page);
  console.log(`drawer open: ${JSON.stringify(opened)}`);

  expect(opened[PARTS.layout] ?? 0, "the layout did not draw the opened drawer").toBeGreaterThan(0);
  // Opening the drawer gives the app bar and the main area nothing new; what the drawer's state changes inside them
  // (the menu control's aria-expanded) they redraw themselves.
  expect({
    appBar: opened[`${PARTS.appBar} from its parent`] ?? 0,
    main: opened[`${PARTS.main} from its parent`] ?? 0,
    page: opened[PARTS.page] ?? 0
  }, "opening the drawer made the layout redraw these, or ran the page again").toEqual({ appBar: 0, main: 0, page: 0 });
});
