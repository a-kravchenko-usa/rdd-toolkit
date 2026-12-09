import { chmodSync, existsSync, mkdirSync, readFileSync, readdirSync, symlinkSync, writeFileSync } from "node:fs";
import path from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import { createDocuments } from "../src/server/documents/index.js";
import type { Documents } from "../src/server/documents/index.js";
import { cleanupRoots, send } from "./clients.js";
import type { TestInstance } from "./clients.js";
import { DocClient, projectWith, startWithDocuments } from "./documents-helpers.js";
import { TerminalClient, authenticated } from "./terminal-client.js";
import { runStudio } from "../src/server/run.js";
import { BUILT_PAGE } from "./clients.js";

// Story v2/005, slice 10 (FR-036 to FR-039, PD-6c, E-8; AC-045, AC-046, AC-047, AC-048, AC-051 for the settings write, AC-063): the settings file over real Core, and the
// theme message and the first paint on the channel.

vi.setConfig({ testTimeout: 30_000 });
const opened: Documents[] = [];
const running: TestInstance[] = [];
afterEach(async () => {
  for (const documents of opened.splice(0)) await documents.dispose();
  for (const instance of running.splice(0)) await instance.stop("SIGINT");
  cleanupRoots();
});

async function documentsFor(files: Record<string, string | Uint8Array>) {
  const root = projectWith(files);
  const documents = createDocuments({ root, onFault: () => undefined });
  opened.push(documents);
  await documents.settings.load();
  return { root, documents, file: path.join(root, ".rdd", "local.json") };
}

describe("reading the theme once at start (FR-038, AC-048)", () => {
  it("a missing file means System, and a stored light, dark or system is read; an unrecognized value means System", async () => {
    expect((await documentsFor({})).documents.settings.theme).toBe("system");
    expect((await documentsFor({ ".rdd/local.json": '{"studio":{"theme":"dark"}}' })).documents.settings.theme).toBe("dark");
    expect((await documentsFor({ ".rdd/local.json": '{"studio":{"theme":"light"}}' })).documents.settings.theme).toBe("light");
    expect((await documentsFor({ ".rdd/local.json": '{"studio":{"theme":"purple"}}' })).documents.settings.theme).toBe("system");
  });

  it("an invalid, unreadable or non-object file never blocks the page: System for the instance, and the file is never touched", async () => {
    for (const content of ["{not json", "[]", "7", "null", Buffer.from([0xff, 0xfe, 0x00])]) {
      const { documents, file } = await documentsFor({ ".rdd/local.json": content });
      expect(documents.settings.theme, String(content)).toBe("system");
      expect(readFileSync(file).equals(Buffer.from(content))).toBe(true);
    }
    const huge = await documentsFor({ ".rdd/local.json": `{"studio":{"theme":"dark"},"pad":"${"x".repeat(70_000)}"}` });
    expect(huge.documents.settings.theme, "over 64 KiB").toBe("system");
  });
});

describe("remembering the choice (FR-036, FR-038, PD-6c)", () => {
  it("creates the file with the choice when there is none (two-space JSON, one line feed), and creates nothing else in the project", async () => {
    const { root, documents, file } = await documentsFor({ "knowledge/a.md": "x", ".gitignore": "node_modules\n" });
    const before = JSON.stringify([readdirSync(root).sort(), readdirSync(path.join(root, "knowledge")).sort(), readFileSync(path.join(root, ".gitignore"), "utf8")]);
    expect(await documents.settings.set("dark")).toEqual({ remembered: true });
    expect(readFileSync(file, "utf8")).toBe('{\n  "studio": {\n    "theme": "dark"\n  }\n}\n');
    expect(documents.settings.theme).toBe("dark");
    expect(readdirSync(path.join(root, ".rdd")).filter((name) => name !== "local.json")).toEqual([]);
    expect(JSON.stringify([readdirSync(root).sort(), readdirSync(path.join(root, "knowledge")).sort(), readFileSync(path.join(root, ".gitignore"), "utf8")]), "no ignore file or other file touched").toBe(before);
    expect(readFileSync(file, "utf8")).not.toMatch(/key|ticket|capability|knowledge|\/Users|\/private/i);
  });

  it("merges into an existing file: unrecognized properties and the other properties of `studio` survive, and the choice is written", async () => {
    const original = JSON.stringify({ other: { nested: [1, 2, { a: true }] }, studio: { theme: "light", future: "keep me" }, note: "hand written" });
    const { documents, file } = await documentsFor({ ".rdd/local.json": original });
    expect(await documents.settings.set("system")).toEqual({ remembered: true });
    expect(JSON.parse(readFileSync(file, "utf8"))).toEqual({ other: { nested: [1, 2, { a: true }] }, studio: { theme: "system", future: "keep me" }, note: "hand written" });
    expect(readFileSync(file, "utf8").endsWith("\n")).toBe(true);
  });

  it("never overwrites an invalid file or one whose `studio` is not an object: the choice applies for the instance and `remembered` is false with the reason", async () => {
    for (const content of ["{broken", "[1]", '{"studio":"text"}', '{"studio":[1]}']) {
      const { documents, file } = await documentsFor({ ".rdd/local.json": content });
      expect(await documents.settings.set("dark"), content).toEqual({ remembered: false, reason: "invalid" });
      expect(documents.settings.theme).toBe("dark");
      expect(readFileSync(file, "utf8")).toBe(content);
    }
  });

  it("a link or a directory at the settings path is not followed or replaced: not remembered, the target untouched", async () => {
    const root = projectWith({ "outside.json": '{"studio":{"theme":"light"}}', ".rdd/keep": "" });
    symlinkSync(path.join(root, "outside.json"), path.join(root, ".rdd", "local.json"));
    const documents = createDocuments({ root, onFault: () => undefined });
    opened.push(documents);
    await documents.settings.load();
    expect(documents.settings.theme).toBe("system");
    expect(await documents.settings.set("dark")).toEqual({ remembered: false, reason: "invalid" });
    expect(readFileSync(path.join(root, "outside.json"), "utf8")).toBe('{"studio":{"theme":"light"}}');
  });

  it("when the folder cannot be written the choice still applies and the answer says it could not be remembered", async () => {
    if (typeof process.getuid === "function" && process.getuid() === 0) return;
    const { root, documents } = await documentsFor({ ".rdd/x": "" });
    chmodSync(path.join(root, ".rdd"), 0o500);
    try {
      expect(await documents.settings.set("dark")).toEqual({ remembered: false, reason: "cannot-write" });
      expect(documents.settings.theme).toBe("dark");
    } finally {
      chmodSync(path.join(root, ".rdd"), 0o700);
    }
  });

  it("a concurrent change between the read and the write is read afresh and written once more, losing neither side", async () => {
    const root = projectWith({ ".rdd/local.json": '{"a":1}' });
    let interfered = false;
    const documents = createDocuments({
      root,
      hooks: {
        core: {
          point: (point) => {
            if (point !== "prepared" || interfered) return;
            interfered = true;
            writeFileSync(path.join(root, ".rdd", "local.json"), '{"a":1,"added":"by another tool"}');
          },
        },
      },
      onFault: () => undefined,
    });
    opened.push(documents);
    expect(await documents.settings.set("dark")).toEqual({ remembered: true });
    expect(JSON.parse(readFileSync(path.join(root, ".rdd", "local.json"), "utf8"))).toEqual({ a: 1, added: "by another tool", studio: { theme: "dark" } });
  });

  it("serializes writes: two choices issued together both finish, in order, and the last is the one stored", async () => {
    const { documents, file } = await documentsFor({});
    const [first, second] = await Promise.all([documents.settings.set("dark"), documents.settings.set("light")]);
    expect([first.remembered, second.remembered]).toEqual([true, true]);
    expect(JSON.parse(readFileSync(file, "utf8"))).toEqual({ studio: { theme: "light" } });
  });
});

describe("the theme message and the first paint on the channel (FR-036, FR-039, FR-047; AC-051, AC-063)", () => {
  it("an authenticated client's choice is remembered and answered; a cookie-only client and a malformed choice close their connection and change nothing; the file is stored with the project", async () => {
    const root = projectWith({});
    const { instance, docs, cookie, capability } = await startWithDocuments({ root });
    running.push(instance);
    const answer = await docs.ask({ type: "settings-theme", theme: "dark" });
    expect(answer).toMatchObject({ kind: "other", message: { type: "settings-result", remembered: true } });
    expect(JSON.parse(readFileSync(path.join(root, ".rdd", "local.json"), "utf8"))).toEqual({ studio: { theme: "dark" } });

    const bare = new TerminalClient(instance, cookie);
    await bare.opened;
    bare.send(JSON.stringify({ type: "settings-theme", id: 1, theme: "light" }));
    expect((await bare.closed).code).toBe(1008);
    for (const bad of [{ id: 1, theme: "purple" }, { id: 1 }, { id: 1, theme: "dark", extra: 1 }, { id: 1, theme: 3 }]) {
      const connection = await authenticated(instance, cookie, capability);
      connection.send(JSON.stringify({ type: "settings-theme", ...bad }));
      expect((await connection.closed).code).toBe(1008);
    }
    expect(JSON.parse(readFileSync(path.join(root, ".rdd", "local.json"), "utf8"))).toEqual({ studio: { theme: "dark" } });
    void DocClient;
    void existsSync;
    void mkdirSync;
  });

  it("serves `/` with the instance's theme as the one replaced literal: System at first, the stored choice after a restart, byte-equal to the built page otherwise", async () => {
    const root = projectWith({ ".rdd/local.json": '{"studio":{"theme":"dark"}}' });
    const { instance, cookie } = await startWithDocuments({ root });
    running.push(instance);
    const page = await send(instance.port, { target: "/", headers: [`Cookie: ${cookie}`, `Origin: http://127.0.0.1:${instance.port}`] });
    expect(page.body).toContain('<html lang="en" data-theme="dark">');
    expect(page.body).not.toContain('data-theme="system"');
    expect(page.status).toBe(200);
    const built = readFileSync(path.join(BUILT_PAGE, "index.html"), "utf8");
    expect(page.body).toBe(built.replace('data-theme="system"', 'data-theme="dark"'));
    expect(page.headers.get("content-length")?.[0]).toBe(String(Buffer.byteLength(page.body)));
  });

  it("serves System for a project with no settings, and every other header of the page unchanged", async () => {
    const { instance, cookie } = await startWithDocuments({ root: projectWith({}) });
    running.push(instance);
    const page = await send(instance.port, { target: "/", headers: [`Cookie: ${cookie}`, `Origin: http://127.0.0.1:${instance.port}`] });
    expect(page.body).toBe(readFileSync(path.join(BUILT_PAGE, "index.html"), "utf8"));
    expect(page.headers.get("content-security-policy")?.[0]).toMatch(/^default-src 'none'; script-src 'self'; style-src 'self'/);
  });

  it("refuses to start when the page lacks the first-paint literal", async () => {
    const { mkdtempSync, mkdirSync: mk, writeFileSync: wf } = await import("node:fs");
    const os = await import("node:os");
    const bad = mkdtempSync(path.join(os.tmpdir(), "rdd-page-"));
    mk(path.join(bad, "assets"));
    wf(path.join(bad, "index.html"), '<!doctype html><html lang="en"><body><div id="root"></div></body></html>');
    const controller = new AbortController();
    const result = await runStudio({ root: projectWith({}), port: undefined, open: false, signal: controller.signal, report: () => undefined, onForcedEnding: () => () => undefined, hooks: { assetsDirectory: bad } });
    expect(result).toEqual({ status: "not-installed", reason: "the page has no first-paint theme token" });
  });
});
