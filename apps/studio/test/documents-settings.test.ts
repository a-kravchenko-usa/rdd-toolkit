import { readFileSync } from "node:fs";
import path from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanupRoots, send, settingsRoot } from "./clients.js";
import type { TestInstance } from "./clients.js";
import { projectWith, startWithDocuments } from "./documents-helpers.js";
import { authenticated } from "./terminal-client.js";
import { runStudio } from "../src/server/run.js";
import { BUILT_PAGE } from "./clients.js";

// Story v3.1/007, slice 4 (FR-022; AC-016): the per-project theme setting is gone. A project's `.rdd/local.json` is neither read nor written, and the old message is refused like
// any unknown one. Story v2/005's first paint on the channel stays: `/` is the built page with the one literal.

vi.setConfig({ testTimeout: 30_000 });
const running: TestInstance[] = [];
afterEach(async () => {
  for (const instance of running.splice(0)) await instance.stop("SIGINT");
  cleanupRoots();
});

describe("a project's `.rdd/local.json` and the old theme message (Story v3.1/007, FR-022)", () => {
  it("`settings-theme` closes the connection of a client that holds the capability, and the file stays as it was", async () => {
    const original = '{"studio":{"theme":"dark"},"note":"kept"}';
    const root = projectWith({ ".rdd/local.json": original });
    const { instance, cookie, capability } = await startWithDocuments({ root });
    running.push(instance);
    const connection = await authenticated(instance, cookie, capability);
    connection.send(JSON.stringify({ type: "settings-theme", id: 1, theme: "light" }));
    expect((await connection.closed).code).toBe(1008);
    expect(readFileSync(path.join(root, ".rdd", "local.json"), "utf8")).toBe(original);
  });

  it("serves `/` with the choice as the one replaced literal, Auto, whatever a project's own `.rdd/local.json` says, byte-equal to the built page (Story v3.1/007, FR-022)", async () => {
    const files: Array<Record<string, string>> = [{ ".rdd/local.json": '{"studio":{"theme":"dark"}}' }, {}];
    const built = readFileSync(path.join(BUILT_PAGE, "index.html"), "utf8");
    expect(built).toContain('<html lang="en" data-theme-choice="auto">');
    for (const settings of files) {
      const { instance, cookie } = await startWithDocuments({ root: projectWith(settings) });
      running.push(instance);
      const page = await send(instance.port, { target: "/", headers: [`Cookie: ${cookie}`, `Origin: http://127.0.0.1:${instance.port}`] });
      expect(page.status).toBe(200);
      expect(page.body).toBe(built);
      expect(page.headers.get("content-length")?.[0]).toBe(String(Buffer.byteLength(page.body)));
      expect(page.headers.get("content-security-policy")?.[0]).toMatch(/^default-src 'none'; script-src 'self'; style-src 'self'/);
    }
  });

  it("refuses to start when the page lacks the first-paint literal", async () => {
    const { mkdtempSync, mkdirSync: mk, writeFileSync: wf } = await import("node:fs");
    const os = await import("node:os");
    const bad = mkdtempSync(path.join(os.tmpdir(), "rdd-page-"));
    mk(path.join(bad, "assets"));
    wf(path.join(bad, "index.html"), '<!doctype html><html lang="en"><body><div id="root"></div></body></html>');
    const controller = new AbortController();
    const result = await runStudio({ root: projectWith({}), port: undefined, open: false, signal: controller.signal, report: () => undefined, onForcedEnding: () => () => undefined, hooks: { assetsDirectory: bad, settingsFolder: settingsRoot() } });
    expect(result).toEqual({ status: "not-installed", reason: "the page has no first-paint theme token" });
  });
});
