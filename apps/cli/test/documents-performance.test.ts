import { existsSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, describe, expect, it, vi } from "vitest";
import { PageClient } from "./document-wire.js";
import { cleanup, initializedProject, launchAddressOf, scratch, startStudio } from "./studio-helpers.js";
import { claimWire, launchWire } from "./terminal-wire.js";

// Story v2/005, slice 12 (NFR-3, NFR-4, FR-042; AC-061; plan §7): ONE recorded measurement of the candidates of NFR-4 on the reference document, and the check that the values of
// plan §7 hold with the stated margin. It is not a performance campaign: each figure is measured once, on this machine, and the test fails only if the value of the plan does not hold.
// Honest scope: no browser is driven. The external change and the save run against the shipped command over the real channel with the page's own session state machine and a real clock;
// Preview, the mode switch and typing (the DOM-free part) are measured in `apps/studio/test/documents-performance.test.ts`. The figures are printed as one line each
// (`DOCUMENT-MEASUREMENT`) for the implementation log.

vi.setConfig({ testTimeout: 90_000 });
afterEach(cleanup);

const repo = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..", "..");
const REFERENCE = path.join(repo, "knowledge", "ongoing", "v2", "stories", "001-existing-project-migration", "01-spec.md");

/** The reference document: the repository's largest (the 135 KB Story specification), or, when it is no longer there, a document of the same size and shape. */
function reference(): { text: string; source: "repository" | "synthetic" } {
  if (existsSync(REFERENCE)) {
    const text = readFileSync(REFERENCE, "utf8");
    if (text.length > 120_000) return { text, source: "repository" };
  }
  const parts: string[] = [];
  for (let section = 0; parts.join("").length < 135_000; section++) {
    parts.push(`## Section ${String(section)}\n\n- **FR-${String(section)}** A requirement with \`code\`, a [link](./other.md#section-${String(section)}) and _emphasis_.\n\n| a | b |\n|---|---|\n| ${String(section)} | x |\n\n\`\`\`ts\nconst value = ${String(section)};\n\`\`\`\n\n`);
  }
  return { text: parts.join(""), source: "synthetic" };
}

const now = (): number => performance.now();
const record = (name: string, value: Record<string, unknown>): void => console.info(`DOCUMENT-MEASUREMENT ${JSON.stringify({ name, ...value })}`);
const ms = (value: number): number => Math.round(value * 10) / 10;

describe("NFR-4 over the real channel: an external change and a save (AC-061)", () => {
  it("reflects an external change within the observation bound plus 1 s, and shows a save as Saved within the maximum delay plus the save", async () => {
    const { text } = reference();
    const root = await initializedProject();
    const file = path.join(root, "knowledge", "reference.md");
    writeFileSync(file, text);
    const home = scratch("rdd-perf-home-");
    const instance = startStudio(root, ["--no-open"], { home });
    const port = await instance.port();
    const { wire } = await claimWire(port, await launchWire(await launchAddressOf(instance)));
    const client = new PageClient(wire);
    const readStart = now();
    const read = await client.open("knowledge/reference.md");
    const readMs = now() - readStart;
    expect(read.ok).toBe(true);
    record("channel-read", { bytes: Buffer.byteLength(text), ms: ms(readMs), limitMs: 100, note: "with the page's render (apps/studio/test/page/documents-performance.test.ts, at most 900 ms) it completes Preview's 1 s" });
    expect(readMs, "the channel's read of the 135 KB document").toBeLessThanOrEqual(100);
    const session = await client.session("knowledge/reference.md");

    // an external change: the page re-checks the open document at every observation message (FR-028), as App.tsx does
    const changed = `${text}\nAn external change.\n`;
    let seen = wire.texts.length;
    writeFileSync(path.join(root, "knowledge", "new.md"), changed);
    const t0 = now();
    renameSync(path.join(root, "knowledge", "new.md"), file);
    await client.until(() => {
      for (const message of wire.texts.slice(seen)) if (message["type"] === "state" || message["type"] === "changes") session.checkDisk();
      seen = wire.texts.length;
      return session.view().text === changed;
    }, "the external change", 15_000);
    const external = now() - t0;

    // a save after an edit and the idle delay (1 s): visible as Saved
    const edited = `${changed}\nAn edit.\n`;
    const e0 = now();
    session.edit(edited);
    await client.until(() => session.view().status.kind === "saved" && readFileSync(file, "utf8") === edited, "the save", 15_000);
    const idleSave = now() - e0;

    // continuous editing: edits 400 ms apart never reach the idle delay, so the first save is at the maximum delay (5 s) after the first edit
    const c0 = now();
    let typed = edited;
    let diskChanged = -1;
    for (let step = 0; step < 20 && diskChanged < 0; step++) {
      typed = `${typed}.`;
      session.edit(typed);
      await new Promise((resolve) => setTimeout(resolve, 400));
      if (readFileSync(file, "utf8") !== edited) diskChanged = now() - c0;
    }
    record("external-change", { ms: ms(external), observationBoundMs: 2000, limitMs: 3000 });
    record("save", { idleSavedMs: ms(idleSave), idleDelayMs: 1000, continuousFirstSaveMs: ms(diskChanged), maximumDelayMs: 5000, limitMs: 6000 });
    expect(external, "an external change reflected").toBeLessThanOrEqual(3000);
    expect(idleSave, "Saved after the idle delay").toBeLessThanOrEqual(6000);
    expect(diskChanged, "the first save during continuous editing happened").toBeGreaterThan(0);
    expect(diskChanged, "within the maximum delay plus the save").toBeLessThanOrEqual(6000);

    instance.child.kill("SIGTERM");
    await instance.done;
  });
});
