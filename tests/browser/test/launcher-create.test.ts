import { existsSync, lstatSync, mkdirSync, readFileSync, readdirSync, symlinkSync } from "node:fs";
import path from "node:path";
import { inflateSync } from "node:zlib";
import { afterEach, describe, expect, it } from "vitest";
import type { Page } from "playwright-core";
import { chunk, png } from "../../../apps/studio/test/png-fixtures.js";
import { ENGINES, NOW, withPage } from "../src/browser.js";
import { INSTALLED_ENTRY, WAIT, form, hosts, mac, object, plist, snapshot, workspace } from "../src/launcher.js";
import { descendants, leftBehind } from "../src/processes.js";

// Story v2.2/005, SC-001 (FR-001 to FR-008, FR-014, FR-016; AC-001, AC-002, AC-006, AC-007, AC-012) and the page's side of SC-006: create a launcher from Studio's page, stop Studio, and
// open the project from the launcher with no Studio running. Studio is the real `rdd studio` with a home of its own, so the one launcher folder and the record are beneath it. The native
// double-click itself is verified by hand; here the launch entry is run as the launcher runs it, through the test's stand-in that records the address instead of opening a browser.

const NAME = "Alice's \"Docs\" $HOME";

/** What the object overlaps among the things that stand around it at rest. */
const overlapping = (page: Page): Promise<string[]> =>
  page.evaluate(() => {
    const own = document.querySelector(".launcher-object")!.getBoundingClientRect();
    const found: string[] = [];
    for (const selector of [".world-chip", ".search-kite", ".world-release", ".tc-button", ".cloud-caption", ".stop-key"]) {
      for (const element of document.querySelectorAll(selector)) {
        const other = element.getBoundingClientRect();
        if (other.width > 0 && own.left < other.right && other.left < own.right && own.top < other.bottom && other.top < own.bottom) found.push(selector);
      }
    }
    return found;
  });

const before = descendants();
let current: Awaited<ReturnType<typeof workspace>> | undefined;
afterEach(async () => {
  await current?.dispose();
  current = undefined;
  expect(await leftBehind(before), "processes left behind").toEqual([]);
});

describe.each(ENGINES)("SC-001: a launcher made from the page opens the project, in %s", (engine) => {
  it("writes nothing until Create, makes exactly one launcher, and then starts Studio again with no terminal", async () => {
    current = await workspace();
    const here = current;
    const address = await here.studio();
    const project = snapshot(here.root);
    const validated = here.validate();

    await withPage(engine, { viewport: { width: 1440, height: 900 }, now: NOW }, async (page, recording) => {
      await page.goto(address);
      await object(page).waitFor(WAIT);
      expect(await object(page).getAttribute("aria-label")).toBe("Make a launcher. Project launcher: none yet. Opens the creation interface.");
      for (const size of [{ width: 1024, height: 768 }, { width: 1440, height: 900 }]) {
        await page.setViewportSize(size);
        await expect.poll(() => overlapping(page), WAIT).toEqual([]);
      }

      // 1. the creation interface, and nothing written
      await object(page).click();
      await form(page).waitFor(WAIT);
      expect(await form(page).getByRole("textbox", { name: "Name" }).inputValue()).toBe("sample-project");
      expect(await form(page).getByRole("radio", { name: "RDD Studio icon (default)" }).getAttribute("aria-checked")).toBe("true");
      expect(await form(page).innerText()).toContain(mac ? "in ~/Applications (your own Applications folder), on this computer only." : "in ~/.local/share/applications (your own application menu folder), on this computer only.");
      // no control for a place: the only file chooser is the icon's
      expect(await form(page).locator("select, [role=combobox]").count()).toBe(0);
      expect(await form(page).locator("[type=file]").count()).toBe(1);
      expect(await form(page).locator(".launcher-icons [type=file][accept='image/png']").count()).toBe(1);
      expect(existsSync(here.folder)).toBe(false);
      expect(existsSync(here.store)).toBe(false);
      expect(existsSync(here.socket)).toBe(false);
      expect(snapshot(here.root)).toEqual(project);

      // 2. a hostile name and a built-in icon
      await form(page).getByRole("textbox", { name: "Name" }).fill(NAME);
      await form(page).getByRole("radio", { name: "Compass icon" }).click();
      await form(page).getByRole("button", { name: "Create launcher" }).click();
      await expect.poll(() => object(page).getAttribute("data-state"), WAIT).toBe("present");
      await form(page).waitFor({ state: "detached", ...WAIT });
      expect(await page.locator(".launcher-announce").innerText()).toContain(`“${NAME}” in it. Studio checked that it is in place.`);
      expect(await object(page).getAttribute("aria-label")).toBe(`${NAME}. Project launcher: present. Opens launcher management.`);
      await expect.poll(() => page.evaluate(() => document.activeElement?.className), WAIT).toBe("launcher-object");

      // exactly one launcher and one record, with the name as typed; the project is unchanged
      const items = readdirSync(here.folder);
      expect(items).toHaveLength(1);
      const item = path.join(here.folder, items[0] as string);
      const record = JSON.parse(readFileSync(path.join(here.store, "record.json"), "utf8")) as Record<string, unknown>;
      expect(readdirSync(here.store).sort()).toEqual(["icon.png", "record.json"]);
      expect(record).toMatchObject({ root: here.root, name: NAME, icon: { kind: "builtin", id: "compass" }, item: items[0], toolkit: INSTALLED_ENTRY });
      expect(Object.keys(record).filter((field) => field !== "nodeMajor")).toEqual(["format", "id", "root", "name", "icon", "item", "node", "toolkit", "path", "created"]);
      if (mac) {
        expect(plist(item)).toMatchObject({ CFBundleDisplayName: NAME, CFBundleName: NAME });
        expect(String(plist(item)["RDDLauncher"])).toContain(`1:${String(record["id"])}:`);
        const shim = readFileSync(path.join(item, "Contents", "MacOS", "launch"), "utf8");
        expect(shim).toContain(`exec "$node" "$entry" launch '${here.key}'`);
        expect(shim).not.toContain("Alice");
      }
      expect(JSON.stringify(record)).not.toMatch(/key=|launch\?|capability|cookie/);
      expect(snapshot(here.root)).toEqual(project);
      expect(here.validate()).toBe(validated);
      expect(existsSync(here.socket)).toBe(true);

      // 3. Stop from the page: nothing runs, a plain confirmation
      await page.locator("button.stop-key").click();
      await page.getByRole("alertdialog", { name: "Stop Studio" }).getByRole("button", { name: "Stop Studio", exact: true }).click();
      await page.getByText("Studio has stopped.", { exact: false }).first().waitFor(WAIT);
      expect(await here.studioEnded()).toBe(0);
      expect(existsSync(here.socket)).toBe(false);
      expect(await object(page).count()).toBe(0);
      expect(recording.pageErrors, "uncaught errors").toEqual([]);
      expect(await recording.violations(), "policy violations").toEqual([]);
    });

    // 4. the launcher, with no Studio running
    expect(await here.launch()).toBe(0);
    expect(here.messages()).toBe("");
    expect(here.addresses()).toEqual([expect.stringMatching(/^http:\/\/127\.0\.0\.1:\d+\/launch\?key=[A-Za-z0-9_-]{43}$/)]);
    expect(hosts(here.root)).toHaveLength(1);
    expect(existsSync(path.join(here.home, "Library", "LaunchAgents"))).toBe(false);
    expect(existsSync(path.join(here.home, ".config", "autostart"))).toBe(false);

    // 5. a new browser: the address works once, the page proves itself and shows the project
    await withPage(engine, { viewport: { width: 1440, height: 900 }, now: NOW }, async (page) => {
      await page.goto(here.addresses()[0] as string);
      await expect.poll(() => object(page).getAttribute("data-state"), WAIT).toBe("present");
      await page.getByText("sample-project", { exact: true }).first().waitFor(WAIT);
      expect(await page.locator("button.stop-key").count()).toBe(1);
      const again = await page.context().browser()!.newContext();
      const replay = await again.newPage();
      await replay.goto(here.addresses()[0] as string);
      await expect.poll(() => replay.locator("body").innerText(), WAIT).toContain("This request was refused.");
    });
  });
});

describe.each(ENGINES)("SC-006, on the page: what is refused is said and changes nothing, in %s", (engine) => {
  it("refuses an empty and an over-long name before sending, and a launcher folder that is a link with the reason, writing nothing", async () => {
    current = await workspace();
    const here = current;
    const elsewhere = path.join(here.base, "elsewhere");
    mkdirSync(elsewhere);
    if (!mac) mkdirSync(path.dirname(here.folder), { recursive: true });
    symlinkSync(elsewhere, here.folder);
    const address = await here.studio();
    await withPage(engine, { viewport: { width: 1440, height: 900 }, now: NOW }, async (page) => {
      await page.goto(address);
      await object(page).waitFor(WAIT);
      await object(page).click();
      const name = form(page).getByRole("textbox", { name: "Name" });
      const create = form(page).getByRole("button", { name: "Create launcher" });
      await name.fill("   ");
      expect(await form(page).innerText()).toContain("Enter a name.");
      expect(await create.isDisabled()).toBe(true);
      await name.fill("x".repeat(61));
      expect(await form(page).innerText()).toContain("Use 60 characters or fewer.");
      expect(await create.isDisabled()).toBe(true);
      await name.fill("Docs");
      await create.click();
      await expect.poll(() => form(page).innerText(), WAIT).toContain("is a link, so no launcher was made. Nothing was written.");
      // Escape puts the window away and the focus is on the object again
      await page.keyboard.press("Escape");
      await form(page).waitFor({ state: "detached", ...WAIT });
      await expect.poll(() => page.evaluate(() => document.activeElement?.className), WAIT).toBe("launcher-object");
    });
    expect(readdirSync(elsewhere)).toEqual([]);
    expect(lstatSync(here.folder).isSymbolicLink()).toBe(true);
    expect(existsSync(here.store)).toBe(false);
  });
});

describe("the arrival of the icon after a creation (FR-008, AC-007), in chromium", () => {
  it.each([
    ["no-preference", true],
    ["reduce", false],
  ] as const)("with the motion preference %s, flies to the object: %s", async (motion, flies) => {
    current = await workspace();
    const here = current;
    const address = await here.studio();
    await withPage("chromium", { viewport: { width: 1440, height: 900 }, now: NOW }, async (page) => {
      await page.emulateMedia({ reducedMotion: motion });
      await page.addInitScript(() => {
        new MutationObserver(() => {
          if (document.querySelector(".launcher-flight") !== null) (window as unknown as { flew?: boolean }).flew = true;
        }).observe(document, { childList: true, subtree: true });
      });
      await page.goto(address);
      await object(page).waitFor(WAIT);
      await object(page).click();
      await form(page).getByRole("button", { name: "Create launcher" }).click();
      await expect.poll(() => object(page).getAttribute("data-state"), WAIT).toBe("present");
      await form(page).waitFor({ state: "detached", ...WAIT });
      // the end state is the same either way: the chosen icon on the object, and nothing in flight
      await expect.poll(() => object(page).locator("[data-face=studio]").count(), WAIT).toBe(1);
      expect(await page.locator(".launcher-flight").count()).toBe(0);
      expect(await page.evaluate(() => (window as unknown as { flew?: boolean }).flew === true)).toBe(flies);
    });
  });
});

/** The colour of a one-pixel PNG screenshot (one row, so no filter refers to another). */
function colourOf(bytes: Buffer): number[] {
  const data: Buffer[] = [];
  for (let at = 8; at < bytes.length; ) {
    const length = bytes.readUInt32BE(at);
    if (bytes.toString("ascii", at + 4, at + 8) === "IDAT") data.push(bytes.subarray(at + 8, at + 8 + length));
    at += 12 + length;
  }
  return [...inflateSync(Buffer.concat(data)).subarray(1, 4)];
}

/** What is painted at the middle of the object's face. */
async function faceColour(page: Page): Promise<number[]> {
  const box = (await object(page).boundingBox())!;
  // `caret: "initial"`: by default the screenshot itself adds a style to the page, which the page's policy refuses
  return colourOf(await page.screenshot({ caret: "initial", clip: { x: Math.round(box.x + box.width - 8 - 17), y: Math.round(box.y + 9 + 17), width: 1, height: 1 } }));
}
const close = (found: number[], wanted: readonly number[]): boolean => wanted.every((value, i) => Math.abs((found[i] as number) - value) <= 6);

describe.each(ENGINES)("SC-006 step 2: an uploaded icon on the page, in %s", (engine) => {
  it("refuses each bad file with its reason, storing nothing, and takes a 4,096-pixel PNG that is then drawn on the object, also after a reload", async () => {
    current = await workspace();
    const here = current;
    const address = await here.studio();
    const colour = [20, 110, 200] as const;
    const good = png(4096, 4096, { colour });
    const bad: Array<[string, Buffer, string]> = [
      ["text.png", Buffer.from("not a picture"), "That file is not a PNG."],
      ["bad-crc.png", Buffer.concat([good.subarray(0, good.length - 4), Buffer.from([0, 0, 0, 1])]), "That PNG is incomplete."],
      ["cut.png", png(256).subarray(0, 40), "That PNG is incomplete."],
      ["trailing.png", Buffer.concat([png(256), Buffer.from("x")]), "That PNG is incomplete."],
      ["wide.png", png(512, 256), "That image is not square."],
      ["small.png", png(255), "That image is smaller than 256 pixels."],
      ["large.png", png(4097, 4097), "That image is larger than 4,096 pixels."],
      ["heavy.png", png(256, 256, { pad: 5 * 1024 * 1024 }), "That image is larger than 5 MiB."],
      ["moving.png", png(256, 256, { extra: [chunk("acTL", Buffer.alloc(8))] }), "That PNG is animated."],
    ];
    await withPage(engine, { viewport: { width: 1440, height: 900 }, now: NOW }, async (page, recording) => {
      await page.goto(address);
      await object(page).waitFor(WAIT);
      await object(page).click();
      const chooser = form(page).locator("input[type=file]");
      for (const [name, buffer, words] of bad) {
        await chooser.setInputFiles({ name, mimeType: "image/png", buffer });
        await expect.poll(() => form(page).innerText(), { ...WAIT, message: name }).toContain(words);
        expect(await form(page).getByRole("radio").count(), name).toBe(9);
      }
      expect(existsSync(here.store)).toBe(false);
      expect(existsSync(here.folder)).toBe(false);

      await chooser.setInputFiles({ name: "mine.png", mimeType: "image/png", buffer: good });
      const mine = form(page).getByRole("radio", { name: /^Your image: mine\.png · 4096 × 4096/ });
      await mine.waitFor(WAIT);
      expect(await mine.getAttribute("aria-checked")).toBe("true");
      await form(page).getByRole("button", { name: "Create launcher" }).click();
      await expect.poll(() => object(page).getAttribute("data-state"), WAIT).toBe("present");
      await form(page).waitFor({ state: "detached", ...WAIT });
      expect(readFileSync(path.join(here.store, "icon.png")).equals(good)).toBe(true);
      // The page's policy is checked before each screenshot: in WebKit the screenshot tool itself adds a style to the page, which the policy refuses. Everything Studio does happens
      // before one of the two checks, each of which must find nothing at all.
      await object(page).locator("canvas").waitFor(WAIT);
      expect(await recording.violations(), "policy violations of the refusals, the upload and the creation").toEqual([]);
      await expect.poll(async () => close(await faceColour(page), colour), WAIT).toBe(true);

      // after a reload the picture comes from Studio (a new document, with a record of violations of its own)
      await page.reload();
      await expect.poll(() => object(page).getAttribute("data-state"), WAIT).toBe("present");
      await object(page).locator("canvas").waitFor(WAIT);
      await object(page).click();
      await page.locator(".launcher-facts canvas").waitFor(WAIT);
      expect(await recording.violations(), "policy violations after the reload").toEqual([]);
      await expect.poll(async () => close(await faceColour(page), colour), WAIT).toBe(true);
      expect(recording.pageErrors, "uncaught errors").toEqual([]);
    });
  });
});

