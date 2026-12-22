import { createHash } from "node:crypto";
import { chmodSync, cpSync, mkdirSync, readFileSync, readdirSync, statSync, symlinkSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import type { AddressInfo } from "node:net";
import path from "node:path";
import { fileURLToPath } from "node:url";
import type { Locator, Page, WebSocketRoute } from "playwright-core";
import { afterEach, describe, expect, it } from "vitest";
import { GIF, JPEG, SVG, WEBP_LOSSY } from "../../../apps/studio/test/image-fixtures.js";
import { png } from "../../../apps/studio/test/png-fixtures.js";
import { ENGINES, NOW, withPage } from "../src/browser.js";
import { descendants, leftBehind } from "../src/processes.js";
import { launchStudio } from "../src/studio.js";

// Story v2.4/005, the images of Studio's Preview in real browsers (plan section 7.2), in Chromium and in WebKit, against the real Studio on a synthetic project.
// SC-001: the root README shows its images. SC-002: variants and sizes follow Studio. SC-003: an author adds and replaces an image. SC-004: a hostile document
// stays harmless. SC-005: many large images and a lost connection.

const repository = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..", "..");
const NIGHT = new Date("2026-06-21T23:30:00-05:00");
const WAIT = { timeout: 30_000 };
const VIEW = { width: 1280, height: 860 };

const before = descendants();
afterEach(async () => {
  expect(await leftBehind(before), "processes left behind").toEqual([]);
});

async function enter(page: Page, name: RegExp): Promise<void> {
  const entry = page.locator("button.world-level", { hasText: name }).first();
  await entry.waitFor({ state: "attached", ...WAIT });
  await entry.focus();
  await page.keyboard.press("Enter");
}

/** Every file of the project with its digest. */
function digests(root: string): Record<string, string> {
  const found: Record<string, string> = {};
  for (const name of readdirSync(root, { recursive: true }).map(String).sort()) {
    const file = path.join(root, name);
    if (statSync(file).isFile()) found[name.split(path.sep).join("/")] = createHash("sha256").update(readFileSync(file)).digest("hex");
  }
  return found;
}

/** The images Preview asked for, as the page sent them. */
function imageRequests(page: Page): string[] {
  const asked: string[] = [];
  page.on("websocket", (socket) =>
    socket.on("framesent", ({ payload }) => {
      if (typeof payload !== "string") return;
      const message = JSON.parse(payload) as { type?: string; path?: string };
      if (message.type === "doc-image") asked.push(message.path ?? "");
    }),
  );
  return asked;
}

/** What an image on the page really shows: its own size and the colour of one of its pixels. */
function drawn(image: Locator): Promise<{ width: number; height: number; colour: number[] }> {
  return image.evaluate((element) => {
    const picture = element as HTMLImageElement;
    const canvas = document.createElement("canvas");
    canvas.width = picture.naturalWidth;
    canvas.height = picture.naturalHeight;
    const context = canvas.getContext("2d");
    context?.drawImage(picture, 0, 0);
    return { width: picture.naturalWidth, height: picture.naturalHeight, colour: [...(context?.getImageData(1, 1, 1, 1).data ?? [])].slice(0, 3) };
  });
}

const STORY = "knowledge/ongoing/v1/stories/001-sample-story";
const RELEASED = "knowledge/ongoing/v0/stories/001-released-story";
const SPEC = `${STORY}/01-spec.md`;
const ORIGINAL = `# Sample specification\n\n![First picture](first.png)\n\n[The released copy](/${RELEASED}/01-spec.md)\n`;
const ADDED = "\n![Second picture](second.png)";

const RED = { width: 24, height: 16, colour: [200, 40, 40] };
const GREEN = { width: 32, height: 20, colour: [40, 160, 80] };
const BLUE = { width: 48, height: 30, colour: [40, 80, 200] };
const picture = (of: typeof RED): Buffer => png(of.width, of.height, { colour: of.colour as [number, number, number] });

/**
 * WebKit reports the inline styles of an SVG drawn as an image against the page's policy (plan risk R-4): harmless, and the only report allowed. Every other
 * report, in either engine, is a failure.
 */
const unexpected = (engine: string, reports: readonly string[]): string[] => reports.filter((report) => !(engine === "webkit" && /style-src-elem inline|apply a stylesheet because[^]*style-src/i.test(report)));

/** The box an image takes, and the width of the line it stands in. */
function boxOf(image: Locator): Promise<{ width: number; height: number; line: number }> {
  return image.evaluate((element) => {
    const box = element.getBoundingClientRect();
    return { width: Math.round(box.width), height: Math.round(box.height), line: Math.round((element.parentElement as HTMLElement).closest("p, em, div")?.getBoundingClientRect().width ?? 0) };
  });
}

const sideways = (body: Locator): Promise<number> => body.evaluate((element) => element.scrollWidth - element.clientWidth);

describe.each(ENGINES)("SC-001: the README shows its images, in %s", (engine) => {
  it("shows the logo, the lifecycle diagram and the screenshot at their sizes, the caption as emphasis and no layout markup", async () => {
    const studio = await launchStudio({
      prepare: (root) => {
        cpSync(path.join(repository, "README.md"), path.join(root, "README.md"));
        cpSync(path.join(repository, "docs", "assets"), path.join(root, "docs", "assets"), { recursive: true });
      },
    });
    try {
      await withPage(engine, { viewport: VIEW, now: NOW }, async (page, recording) => {
        await page.goto(studio.launchAddress);
        await page.getByText("Up to date").waitFor(WAIT);
        const scroll = page.getByRole("button", { name: "Project README" });
        await scroll.waitFor({ state: "attached", ...WAIT });
        await scroll.focus();
        await page.keyboard.press("Enter");
        const body = page.locator(".fw .world-window-body");
        const shown = body.locator("img.preview-image:not([hidden])");
        await expect.poll(() => shown.count(), WAIT).toBe(3);
        await expect.poll(() => body.locator(".image-marker").count(), WAIT).toBe(0);

        const logo = await boxOf(body.getByRole("img", { name: "RDD Toolkit logo" }));
        expect([logo.width, logo.height]).toEqual([120, 120]);
        const lifecycle = await boxOf(body.getByRole("img", { name: /^The Story lifecycle/ }));
        expect(lifecycle.width).toBeGreaterThan(300);
        expect(lifecycle.width).toBeLessThanOrEqual(lifecycle.line);
        expect(lifecycle.width / lifecycle.height).toBeCloseTo(2624 / 1218, 1);
        const screenshot = await boxOf(body.getByRole("img", { name: /^Studio's view/ }));
        expect(screenshot.width).toBeLessThanOrEqual(640);
        expect(screenshot.width).toBeGreaterThan(300);
        expect(screenshot.width / screenshot.height).toBeCloseTo(2298 / 2034, 1);

        expect(await body.locator(".preview").innerText(), "no comment, wrapper or picture markup is visible").not.toMatch(/<!--|<\/?(div|p|picture|source|img)[\s>/]/);
        await expect.poll(() => body.locator("em", { hasText: "Stories in Studio's visual world" }).innerText()).toBe("Stories in Studio's visual world: one finished, four in progress. Illustration from the RDD Toolkit website, using a fictional sample project.");
        expect(await sideways(body)).toBeLessThanOrEqual(0);
        expect(unexpected(engine, await recording.violations())).toEqual([]);
        expect(recording.pageErrors).toEqual([]);
        expect(unexpected(engine, recording.consoleErrors)).toEqual([]);
      });
    } finally {
      await studio.close();
    }
  }, 120_000);
});

const VARIANTS = `# Variants

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="dark.png">
  <img src="light.png" alt="picture">
</picture>

<img src="wide.png" alt="pixels" width="200">

<img src="wide.png" alt="percent" width="50%">

<img src="wide.png" alt="both" width="300" height="100">

<img src="wide.png" alt="both reduced" width="2000" height="1000">

<img src="wide.png" alt="height" height="40">

<img src="small.png" alt="invalid" width="12px">

![natural](wide.png)

![jpeg](a.jpg) ![gif](a.gif) ![webp](a.webp) ![svg](a.svg)
`;

describe.each(ENGINES)("SC-002: variants and sizes follow Studio, in %s", (engine) => {
  it("shows the variant of the theme Studio shows, whatever the system prefers, and every requested size", async () => {
    // a launch address opens one page only, so each system preference has a Studio of its own
    for (const system of ["light", "dark"] as const) {
      const studio = await launchStudio({
        files: { [SPEC]: VARIANTS },
        prepare: (root) => {
          const put = (name: string, bytes: Uint8Array) => writeFileSync(path.join(root, STORY, name), bytes);
          put("light.png", picture(RED));
          put("dark.png", picture(BLUE));
          put("small.png", picture(GREEN));
          put("wide.png", png(1600, 400));
          put("a.jpg", JPEG);
          put("a.gif", GIF);
          put("a.webp", WEBP_LOSSY);
          put("a.svg", SVG);
        },
      });
      try {
        await withPage(engine, { viewport: VIEW, now: NIGHT }, async (page, recording) => {
          await page.emulateMedia({ colorScheme: system });
          const asked = imageRequests(page);
          await page.goto(studio.launchAddress);
          await page.getByText("Up to date").waitFor(WAIT);
          await enter(page, /^v1, version folder/);
          await enter(page, /^stories, Stories folder/);
          await enter(page, /^001-sample-story, Story/);
          await enter(page, /^01-spec\.md/);
          const body = page.locator(".fw .world-window-body");
          const shown = body.locator("img.preview-image:not([hidden])");
          const variant = body.getByRole("img", { name: "picture" });
          await expect.poll(() => shown.count(), WAIT).toBe(12);

          // 1. Studio is dark
          await expect.poll(() => drawn(variant), WAIT).toEqual(BLUE);
          expect(asked).toContain(`${STORY}/dark.png`);
          expect(asked, "only the variant in use is asked for").not.toContain(`${STORY}/light.png`);

          // 2. Studio turns light, with the document open
          await page.clock.setFixedTime(NOW);
          await page.evaluate(() => void document.dispatchEvent(new Event("visibilitychange")));
          await expect.poll(async () => ((await shown.count()) === 12 ? drawn(variant) : undefined), WAIT).toEqual(RED);
          expect(asked.filter((name) => name.endsWith("wide.png")), "nothing is read twice").toHaveLength(1);

          const box = (name: string) => boxOf(body.getByRole("img", { name, exact: true }));
          expect(await box("pixels")).toMatchObject({ width: 200, height: 50 });
          const percent = await box("percent");
          expect(Math.abs(percent.width - percent.line / 2)).toBeLessThanOrEqual(1);
          expect(Math.abs(percent.height - percent.width / 4)).toBeLessThanOrEqual(1);
          expect(await box("both")).toMatchObject({ width: 300, height: 100 });
          const reduced = await box("both reduced");
          expect(reduced.width).toBe(reduced.line);
          expect(Math.abs(reduced.height - reduced.width / 2), "the requested proportions").toBeLessThanOrEqual(1);
          expect(await box("height")).toMatchObject({ width: 160, height: 40 });
          expect(await box("invalid")).toMatchObject({ width: 32, height: 20 });
          const natural = await box("natural");
          expect(natural.width).toBe(natural.line);
          expect(Math.abs(natural.height - natural.width / 4)).toBeLessThanOrEqual(1);
          expect(await box("jpeg")).toMatchObject({ width: 24, height: 16 });
          expect(await box("gif")).toMatchObject({ width: 1, height: 1 });
          expect(await box("webp")).toMatchObject({ width: 24, height: 16 });
          expect(await box("svg")).toMatchObject({ width: 24, height: 16 });
          expect(await sideways(body)).toBeLessThanOrEqual(0);
          expect(unexpected(engine, await recording.violations())).toEqual([]);
          expect(recording.pageErrors).toEqual([]);
          expect(unexpected(engine, recording.consoleErrors)).toEqual([]);
        });
      } finally {
        await studio.close();
      }
    }
  }, 180_000);
});

// Added at slice 1 (not in the plan's text): images that arrive after Preview has gone to a section must not move the reader away from it.
const PLACE = `${STORY}/place.md`;
const PLACE_TEXT = `# Place\n\n![a](tall-a.png)\n\n![b](tall-b.png)\n\n![c](tall-c.png)\n\n## Far section\n\n${"A line of the far section.\n\n".repeat(40)}`;

/** How far below the top of the window's text the heading of the section stands. */
function fromTop(body: Locator): Promise<number> {
  return body.evaluate((element) => {
    const heading = [...element.querySelectorAll("h2")].find((one) => one.textContent === "Far section");
    return (heading?.getBoundingClientRect().top ?? 10_000) - element.getBoundingClientRect().top;
  });
}

describe.each(ENGINES)("a link to a section below images, in %s", (engine) => {
  it("stays at the section when the images above it have arrived", async () => {
    const studio = await launchStudio({
      files: { [SPEC]: `# Sample specification\n\n[The far section](place.md#far-section)\n`, [PLACE]: PLACE_TEXT },
      prepare: (root) => {
        for (const name of ["a", "b", "c"]) writeFileSync(path.join(root, STORY, `tall-${name}.png`), png(200, 500));
      },
    });
    try {
      await withPage(engine, { viewport: VIEW, now: NOW }, async (page, recording) => {
        await page.goto(studio.launchAddress);
        await page.getByText("Up to date").waitFor(WAIT);
        await enter(page, /^v1, version folder/);
        await enter(page, /^stories, Stories folder/);
        await enter(page, /^001-sample-story, Story/);
        await enter(page, /^01-spec\.md/);
        const body = page.locator(".fw .world-window-body");
        await body.getByRole("link", { name: "The far section" }).click();
        await expect.poll(() => body.locator("img.preview-image:not([hidden])").count(), WAIT).toBe(3);
        await expect.poll(() => fromTop(body), { timeout: 5_000 }).toBeLessThan(120);
        expect(await fromTop(body)).toBeGreaterThan(-20);
        expect(recording.pageErrors).toEqual([]);
        expect(recording.consoleErrors).toEqual([]);
      });
    } finally {
      await studio.close();
    }
  }, 120_000);
});

describe.each(ENGINES)("SC-003: an author adds and replaces an image, in %s", (engine) => {
  it("shows what the text names, asks only for what is new, shows the new file after reopening, and shows a released copy read-only", async () => {
    const studio = await launchStudio({
      files: {
        [SPEC]: ORIGINAL,
        "knowledge/ongoing/v0/v0.md": "# v0\n\n- **Status:** Released\n",
        [`${RELEASED}/01-spec.md`]: "# Released specification\n\n![Released picture](first.png)\n",
      },
      prepare: (root) => {
        mkdirSync(path.join(root, RELEASED), { recursive: true });
        writeFileSync(path.join(root, STORY, "first.png"), picture(RED));
        writeFileSync(path.join(root, STORY, "second.png"), picture(GREEN));
        writeFileSync(path.join(root, RELEASED, "first.png"), picture(GREEN));
      },
    });
    try {
      await withPage(engine, { viewport: VIEW, now: NOW }, async (page, recording) => {
        const asked = imageRequests(page);
        await page.goto(studio.launchAddress);
        await page.getByText("Up to date").waitFor(WAIT);
        const atStart = digests(studio.root);
        await enter(page, /^v1, version folder/);
        await enter(page, /^stories, Stories folder/);
        await enter(page, /^001-sample-story, Story/);
        await enter(page, /^01-spec\.md/);
        const body = page.locator(".fw .world-window-body");
        const shown = body.locator("img.preview-image:not([hidden])");
        await expect.poll(() => shown.count(), WAIT).toBe(1);
        expect(await drawn(shown.first())).toEqual(RED);
        expect(await shown.first().getAttribute("alt")).toBe("First picture");
        expect(asked).toEqual([`${STORY}/first.png`]);

        // 1. the second image's address is typed in Source, and Preview is shown again before the save: only the new one is asked for
        await body.getByLabel("Source").check();
        const source = body.locator(".cm-content");
        await source.waitFor(WAIT);
        await source.focus();
        await page.keyboard.press(process.platform === "darwin" ? "Meta+ArrowDown" : "Control+End");
        await page.keyboard.type(ADDED);
        expect(asked, "nothing is asked for while typing in Source").toHaveLength(1);
        await body.getByLabel("Preview").check();
        await expect.poll(() => shown.count(), WAIT).toBe(2);
        expect(await drawn(shown.nth(0))).toEqual(RED);
        expect(await drawn(shown.nth(1))).toEqual(GREEN);
        expect(asked).toEqual([`${STORY}/first.png`, `${STORY}/second.png`]);
        await expect.poll(() => readFileSync(path.join(studio.root, SPEC), "utf8"), WAIT).toBe(ORIGINAL + ADDED);

        // 2. the first image is replaced on disk; 3. the document is closed and opened again
        writeFileSync(path.join(studio.root, STORY, "first.png"), picture(BLUE));
        await page.getByRole("button", { name: "Close document" }).click();
        await expect.poll(() => shown.count(), WAIT).toBe(0);
        await enter(page, /^01-spec\.md/);
        await expect.poll(() => shown.count(), WAIT).toBe(2);
        expect(await drawn(shown.nth(0))).toEqual(BLUE);
        await body.getByLabel("Source").check();
        await source.waitFor(WAIT);
        expect((await body.locator(".cm-line").allTextContents()).join("\n"), "Source shows the exact text").toBe(ORIGINAL + ADDED);
        await body.getByLabel("Preview").check();

        // 4. the released copy, reached by the document's own link
        await body.getByRole("link", { name: "The released copy" }).click();
        await body.getByText("Released specification").waitFor(WAIT);
        await expect.poll(() => shown.count(), WAIT).toBe(1);
        expect(await drawn(shown.first())).toEqual(GREEN);
        await expect.poll(() => body.locator(".doc-kind").innerText(), WAIT).toMatch(/released/i);

        const atEnd = digests(studio.root);
        expect(Object.keys(atEnd), "no file was added or removed").toEqual(Object.keys(atStart));
        expect(Object.keys(atEnd).filter((name) => atEnd[name] !== atStart[name])).toEqual([SPEC, `${STORY}/first.png`].sort());
        expect([...recording.origins].map((origin) => origin.replace(/^ws:/, "http:")).filter((origin) => origin !== studio.origin && origin !== "blob://")).toEqual([]);
        expect(await recording.violations()).toEqual([]);
        expect(recording.pageErrors).toEqual([]);
        expect(recording.consoleErrors).toEqual([]);
      });
    } finally {
      await studio.close();
    }
  }, 120_000);
});

/** A server of the test's own, to which nothing may ever come. */
async function otherServer(): Promise<{ address: string; requests: string[]; close: () => Promise<void> }> {
  const requests: string[] = [];
  const server = createServer((request, response) => {
    requests.push(request.url ?? "");
    response.end();
  });
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  return { address: `http://127.0.0.1:${String((server.address() as AddressInfo).port)}`, requests, close: () => new Promise((resolve) => server.close(() => resolve())) };
}

const hostileSvg = (other: string): string => `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="40" height="30" onload="fetch('${other}/onload')">
<script>fetch("${other}/script"); window.sentinel = "svg";</script>
<script href="${other}/external.js"/>
<style>@import url("${other}/import.css"); rect { fill: url("${other}/fill.svg#a"); }</style>
<image href="${other}/inner.png" width="10" height="10"/>
<use xlink:href="${other}/use.svg#a"/>
<rect width="40" height="30" fill="#2850a0" onclick="fetch('${other}/click')"/>
</svg>
`;

const hostile = (other: string): string => `# Hostile

![svg](hostile.svg)

<img src="plain.png" alt="handlers" onerror="window.sentinel='onerror'" onload="window.sentinel='onload'" style="width:900px" class="x" id="evil" srcset="${other}/srcset.png 1x">

![remote](${other}/remote.png)

<img src="${other}/html.png" alt="remote html">

![relative](//127.0.0.1/relative.png)

![data](data:image/png;base64,iVBORw0KGgo=)

![query](plain.png?v=1)

![missing](missing.png)

![outside](../../../../../../outside.png)

![symlink](link.png)

![protected](.env.png)

![big](big.png)

![text](text.png)

![folder](folder.png)

![locked](locked.png)

![broken](broken.svg)

<script>window.sentinel = "script"</script>

<a href="${other}/anchor"><img src="plain.png"></a>

<!-- never closed

text after it
`;

describe.each(ENGINES)("SC-004: a hostile document stays harmless, in %s", (engine) => {
  it("draws the SVG, runs and requests nothing, says why each other image is not shown, and keeps the other HTML as text", async () => {
    const other = await otherServer();
    const studio = await launchStudio({
      files: { [SPEC]: hostile(other.address), [`${STORY}/folder.png/inner.txt`]: "x", [`${STORY}/text.png`]: "plain text, not a picture", [`${STORY}/hostile.svg`]: hostileSvg(other.address), [`${STORY}/broken.svg`]: '<svg xmlns="http://www.w3.org/2000/svg"><rect</svg>' },
      prepare: (root) => {
        const at = (name: string) => path.join(root, STORY, name);
        writeFileSync(at("plain.png"), picture(RED));
        writeFileSync(at(".env.png"), picture(RED));
        writeFileSync(at("big.png"), png(2, 2, { pad: 10 * 1024 * 1024 }));
        writeFileSync(at("locked.png"), picture(RED));
        chmodSync(at("locked.png"), 0o000);
        symlinkSync(at("plain.png"), at("link.png"));
      },
    });
    try {
      await withPage(engine, { viewport: VIEW, now: NOW }, async (page, recording) => {
        await page.goto(studio.launchAddress);
        await page.getByText("Up to date").waitFor(WAIT);
        await enter(page, /^v1, version folder/);
        await enter(page, /^stories, Stories folder/);
        await enter(page, /^001-sample-story, Story/);
        await enter(page, /^01-spec\.md/);
        const body = page.locator(".fw .world-window-body");
        const markers = body.locator(".image-marker");
        await body.getByText("text after it").waitFor(WAIT);
        await expect.poll(async () => (await markers.allTextContents()).filter((text) => text.endsWith("Loading]")).length, WAIT).toBe(0);
        await expect.poll(() => body.locator("img.preview-image:not([hidden])").count(), WAIT).toBe(2);

        const svg = body.getByRole("img", { name: "svg" });
        expect(await boxOf(svg)).toMatchObject({ width: 40, height: 30 });
        const handlers = body.getByRole("img", { name: "handlers" });
        expect((await handlers.evaluate((element) => element.getAttributeNames())).sort()).toEqual(["alt", "class", "src"]);
        for (const image of await body.locator("img").all()) expect(await image.getAttribute("src")).toMatch(/^blob:/);

        expect(await markers.allTextContents()).toEqual(
          [
            ["remote", `${other.address}/remote.png`, "Remote image"],
            ["remote html", `${other.address}/html.png`, "Remote image"],
            ["relative", "//127.0.0.1/relative.png", "Unsupported address"],
            ["data", "data:image/png;base64,iVBORw0KGgo=", "Unsupported address"],
            ["query", "plain.png?v=1", "Unsupported address"],
            ["missing", "missing.png", "Not found"],
            ["outside", "../../../../../../outside.png", "Outside the project"],
            ["symlink", "link.png", "Symbolic link"],
            ["protected", ".env.png", "Protected"],
            ["big", "big.png", "Too large"],
            ["text", "text.png", "Unsupported format"],
            ["folder", "folder.png", "Not a regular file"],
            ["locked", "locked.png", "Unreadable"],
            ["broken", "broken.svg", "Unsupported format"],
          ].map(([alt, address, reason]) => `[image: ${alt ?? ""} — ${address ?? ""} — ${reason ?? ""}]`),
        );

        const shown = await body.locator(".preview").innerText();
        for (const literal of ['<script>window.sentinel = "script"</script>', `<a href="${other.address}/anchor"><img src="plain.png"></a>`, "<!-- never closed", "text after it"]) expect(shown).toContain(literal);
        expect(await page.evaluate("typeof window.sentinel")).toBe("undefined");
        expect(await page.locator(".preview script, .preview [onerror], .preview [onload], .preview [srcset], .preview #evil, .preview .x, .preview a[href]").count()).toBe(0);
        await page.waitForTimeout(500);
        expect(other.requests, "nothing left Studio").toEqual([]);
        expect([...recording.origins].map((origin) => origin.replace(/^ws:/, "http:")).filter((origin) => origin !== studio.origin && origin !== "blob://")).toEqual([]);
        expect(unexpected(engine, await recording.violations())).toEqual([]);
        expect(recording.pageErrors).toEqual([]);
        expect(unexpected(engine, recording.consoleErrors)).toEqual([]);
      });
    } finally {
      chmodSync(path.join(studio.root, STORY, "locked.png"), 0o600);
      await studio.close();
      await other.close();
    }
  }, 120_000);
});

/** A little under the size an image may be: six fit a window's 64 MiB, a seventh does not. */
const LARGE = 9.5 * 1024 * 1024;
const numbered = (prefix: string, count: number): string[] => Array.from({ length: count }, (_, index) => `${prefix}-${String(index + 1)}.png`);
const gallery = (title: string, names: readonly string[]): string => `# ${title}\n\n${names.map((name) => `![${name}](gallery/${name})`).join("\n\n")}\n`;
const LARGE_FIRST = numbered("large", 6);
const SMALL = numbered("small", 100);
const MORE = numbered("more", 8);

function writeGallery(root: string): void {
  mkdirSync(path.join(root, "gallery"), { recursive: true });
  const large = png(2, 2, { pad: Math.round(LARGE) });
  for (const name of [...LARGE_FIRST, ...MORE]) writeFileSync(path.join(root, "gallery", name), large);
  for (const name of SMALL) writeFileSync(path.join(root, "gallery", name), picture(RED));
}

const GALLERY = { "README.md": `${gallery("Gallery", [...LARGE_FIRST, ...SMALL])}\n[More](more.md)\n`, "more.md": gallery("More gallery", MORE) };

/** Opens the root README by its scroll in the world. */
async function openReadme(page: Page): Promise<void> {
  const scroll = page.getByRole("button", { name: "Project README" });
  await scroll.waitFor({ state: "attached", ...WAIT });
  await scroll.focus();
  await page.keyboard.press("Enter");
}

/** Types one line in the terminal (its stand-in shell repeats it) and answers how long it took to come back. */
async function echo(page: Page, text: string): Promise<number> {
  await page.locator(".xterm-helper-textarea").first().focus();
  await page.keyboard.type(text);
  const from = Date.now();
  await page.keyboard.press("Enter");
  await expect.poll(async () => (await page.locator(".xterm-rows").first().innerText()).split(text).length - 1, { timeout: 10_000, interval: 10 }).toBeGreaterThan(1);
  return Date.now() - from;
}

const windowOf = (page: Page, file: RegExp): Locator => page.locator(".fw .world-window-body").filter({ has: page.locator(".doc-path", { hasText: file }) });
const count = (of: Locator, words: string): Promise<number> => of.locator(".image-marker").filter({ hasText: `— ${words}]` }).count();
const drawnCount = (of: Locator): Promise<number> => of.locator("img.preview-image:not([hidden])").count();

describe.each(ENGINES)("SC-005: many large images and a lost connection, in %s", (engine) => {
  it("shows one hundred files of a document and says that the rest are too large, with the terminal answering meanwhile", async () => {
    const studio = await launchStudio({ files: GALLERY, prepare: writeGallery });
    try {
      await withPage(engine, { viewport: VIEW, now: NOW }, async (page, recording) => {
        await page.goto(studio.launchAddress);
        await page.getByText("Up to date").waitFor(WAIT);
        await page.getByRole("button", { name: "Open terminal" }).click();
        await page.locator(".xterm-helper-textarea").first().waitFor({ state: "attached", ...WAIT });
        const quiet = await echo(page, "quiet");
        const from = Date.now();
        await openReadme(page);
        const body = windowOf(page, /^README\.md$/);
        await body.getByRole("heading", { name: "Gallery" }).waitFor(WAIT);
        const pending = await count(body, "Loading");
        const loading = await echo(page, "loading");
        const stillPending = await count(body, "Loading");
        await expect.poll(() => drawnCount(body), { timeout: 60_000 }).toBe(100);
        const all = Date.now() - from;
        await expect.poll(() => count(body, "Too large"), WAIT).toBe(6);
        expect(loading, "the terminal stays usable").toBeLessThan(5_000);
        // the measurement of plan risks R-2 and R-3, for the Story's execution record
        process.stdout.write(`SC-005 ${engine}: echo ${String(quiet)} ms quiet, ${String(loading)} ms while loading (${String(pending)} to ${String(stillPending)} pending); 100 images, 57 MiB, drawn in ${String(all)} ms\n`);
        expect(recording.pageErrors).toEqual([]);
        expect(recording.consoleErrors).toEqual([]);
      });
    } finally {
      await studio.close();
    }
  }, 180_000);

  it("keeps saving and the terminal usable while images are pending, and recovers what a cut connection took", async () => {
    const studio = await launchStudio({ files: { ...GALLERY, [SPEC]: "# Sample specification\n\nA synthetic document.\n" }, prepare: writeGallery });
    try {
      await withPage(engine, { viewport: VIEW, now: NOW }, async (page, recording) => {
        // the channel passes through here, so that images can be held back and the connection cut
        let passing = Number.POSITIVE_INFINITY;
        const held: Array<() => void> = [];
        let current: { page: WebSocketRoute; studio: WebSocketRoute } | undefined;
        await page.routeWebSocket(/\/api\/channel/, (socket) => {
          const server = socket.connectToServer();
          current = { page: socket, studio: server };
          socket.onMessage((message) => server.send(message));
          server.onMessage((message) => {
            const image = typeof message !== "string" && message[0] === 5;
            if (image && passing-- <= 0) held.push(() => socket.send(message));
            else socket.send(message);
          });
        });
        await page.goto(studio.launchAddress);
        await page.getByText("Up to date").waitFor(WAIT);
        await page.getByRole("button", { name: "Open terminal" }).click();
        await page.locator(".xterm-helper-textarea").first().waitFor({ state: "attached", ...WAIT });

        passing = 2;
        await openReadme(page);
        const first = windowOf(page, /^README\.md$/);
        await first.getByRole("heading", { name: "Gallery" }).waitFor(WAIT);
        await expect.poll(() => drawnCount(first), WAIT).toBe(2);
        expect(await count(first, "Loading"), "the text is read while images are pending").toBe(98);
        await page.getByRole("button", { name: "Pin", exact: true }).click();

        // a save in another document, and the terminal, while images are still pending
        await enter(page, /^v1, version folder/);
        await enter(page, /^stories, Stories folder/);
        await enter(page, /^001-sample-story, Story/);
        await enter(page, /^01-spec\.md/);
        const spec = windowOf(page, /01-spec\.md$/);
        await spec.getByLabel("Source").check();
        await spec.locator(".cm-content").focus();
        await page.keyboard.press(process.platform === "darwin" ? "Meta+ArrowDown" : "Control+End");
        await page.keyboard.type("Edited while images load.");
        await expect.poll(() => readFileSync(path.join(studio.root, SPEC), "utf8"), WAIT).toContain("Edited while images load.");
        await expect.poll(() => spec.locator(".doc-status").innerText(), WAIT).toBe("Saved");
        await echo(page, "meanwhile");
        expect(await count(first, "Loading")).toBe(98);

        // released, the images arrive: a hundred files of the document, the rest beyond the bound
        passing = Number.POSITIVE_INFINITY;
        for (const send of held.splice(0)) send();
        await expect.poll(() => drawnCount(first), { timeout: 60_000 }).toBe(100);
        expect(await count(first, "Too large")).toBe(6);

        // a second document with large images, reached by the gallery's own link; the connection is cut after two have arrived
        passing = 2;
        await first.getByRole("link", { name: "More" }).focus();
        await page.keyboard.press("Enter");
        const second = windowOf(page, /^more\.md$/);
        await expect.poll(() => drawnCount(second), WAIT).toBe(2);
        passing = Number.POSITIVE_INFINITY;
        held.length = 0;
        // every change to a drawn image from here on, so that "what was shown stays" is judged on the elements themselves
        await page.evaluate(() => {
          const changes: string[] = [];
          Object.defineProperty(window, "__imageChanges", { value: changes });
          const holdsImage = (node: Node): boolean => node instanceof Element && (node.matches("img.preview-image") || node.querySelector("img.preview-image") !== null);
          new MutationObserver((records) => {
            for (const record of records) {
              if (record.type === "attributes" && (record.target as Element).matches("img.preview-image")) changes.push(`attribute ${String(record.attributeName)}`);
              for (const node of record.removedNodes) if (holdsImage(node)) changes.push(`removed ${(node as Element).tagName}.${(node as Element).className}`);
              for (const node of record.addedNodes) if (holdsImage(node)) changes.push(`added ${(node as Element).tagName}.${(node as Element).className}`);
            }
          }).observe(document.body, { subtree: true, childList: true, attributes: true });
        });
        await current?.studio.close();
        await current?.page.close();
        await expect.poll(() => count(second, "Not available now"), WAIT).toBe(6);
        const afterCut = { changes: await page.evaluate(() => (window as unknown as { __imageChanges: string[] }).__imageChanges.slice(0, 12)), drawn: await drawnCount(second), others: (await second.locator(".image-marker").allTextContents()).filter((text) => !text.endsWith("Not available now]")), path: await second.locator(".doc-path").allTextContents() };
        expect(afterCut, "what was shown stays").toEqual({ changes: [], drawn: 2, others: [], path: ["more.md"] });

        // the page connects again by itself, and the missing images appear, up to the bytes a window holds
        await expect.poll(() => drawnCount(second), { timeout: 60_000 }).toBe(6);
        await expect.poll(() => count(second, "Too large"), WAIT).toBe(2);
        expect(await count(second, "Not available now")).toBe(0);
        expect(recording.pageErrors).toEqual([]);
      });
    } finally {
      await studio.close();
    }
  }, 180_000);
});
