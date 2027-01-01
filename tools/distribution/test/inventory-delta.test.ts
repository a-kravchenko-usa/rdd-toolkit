import { createHash } from "node:crypto";
import { readFileSync, readdirSync, existsSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

// Story v3/005, Slice 23 (FR-054, AC-050, TD-1): the product inventory differs from its state at Implement's start only as the Story's recorded delta says, and the delta names every added, removed or relocated
// first-party file with its reason. A difference the register does not explain fails here, and so does a row for a difference that is not there. Nothing third-party changes.
// The Story's folder is found by its name under any version of `knowledge/ongoing`, so that a version transition that moves the Story does not break the guard.
// A transition that copies the Story leaves several folders: the register is read from the original, the one whose hub names no `Origin Story`.

const repository = path.resolve(import.meta.dirname, "..", "..", "..");
const STORY = "shared-presentation-package-and-appearance-export";

function verificationFolder(): string {
  const ongoing = path.join(repository, "knowledge", "ongoing");
  const found: string[] = [];
  for (const version of readdirSync(ongoing, { withFileTypes: true })) {
    if (!version.isDirectory()) continue;
    const stories = path.join(ongoing, version.name, "stories");
    if (!existsSync(stories)) continue;
    for (const story of readdirSync(stories, { withFileTypes: true })) {
      if (!story.isDirectory() || !story.name.endsWith(`-${STORY}`)) continue;
      const hub = readFileSync(path.join(stories, story.name, `${story.name}.md`), "utf8");
      if (!/^- \*\*Origin Story:\*\*/m.test(hub)) found.push(path.join(stories, story.name, "verification"));
    }
  }
  expect(found, "exactly one original folder of the Story holds the register").toHaveLength(1);
  return found[0] as string;
}

interface Inventory {
  components: Array<{ name: string; summary?: string; entries: Array<{ path: string }> } & Record<string, unknown>>;
}
const folder = verificationFolder();
const start = JSON.parse(readFileSync(path.join(folder, "baseline", "inventory-start.json"), "utf8")) as Inventory;
const current = JSON.parse(readFileSync(path.join(repository, "tools", "distribution", "contract", "inventory.json"), "utf8")) as Inventory;
/**
 * Declarations made after this Story, each by another piece of work, so that the register above stays the Story's own unchanged record. Each is an exact path: any other
 * difference from the starting inventory that the register does not explain still fails.
 */
const LATER_DECLARATIONS = new Map<string, string>([
  ["lib/agents/dist/claude-code-reporting.js", "Story v3/006 module, declared by the Direct Fix of Issue Q-045"],
  ["lib/agents/dist/claude-code-settings.js", "Story v3/006 module, declared by the Direct Fix of Issue Q-045"],
  ["lib/studio/dist/server/reporting/index.js", "Story v3/006 module, declared by the Direct Fix of Issue Q-045"],
  ["lib/studio/dist/server/reporting/socket.js", "Story v3/006 module, declared by the Direct Fix of Issue Q-045"],
  ["lib/studio/dist/server/reporting/tracker.js", "Story v3/006 module, declared by the Direct Fix of Issue Q-045"],
  ["lib/studio/dist/server/attachments/format.js", "Story v2.1/011 module of image attachments (slice 2)"],
  ["lib/studio/dist/server/attachments/index.js", "Story v2.1/011 module of image attachments (slice 2)"],
  ["lib/studio/dist/server/attachments/limits.js", "Story v2.1/011 module of image attachments (slice 2)"],
  ["lib/studio/dist/server/attachments/ownership.js", "Story v2.1/011 module of image attachments (slice 2)"],
  ["lib/studio/dist/server/attachments/store.js", "Story v2.1/011 module of image attachments (slice 2)"],
  ["lib/studio/dist/server/attachments/tree.js", "Story v2.1/011 module of image attachments (slice 2)"],
  ["lib/studio/dist/server/attachments/connection.js", "Story v2.1/011 module of image attachments (slice 3)"],
  ["lib/studio/dist/server/attachments/delivery.js", "Story v2.1/011 module of image attachments (slice 3)"],
  ["lib/studio/dist/server/attachments/protocol.js", "Story v2.1/011 module of image attachments (slice 3)"],
  ["lib/studio/dist/shared/attachments.js", "Story v2.1/011 vocabulary of image attachments shared with the page (slice 3)"],
  ["lib/methodology/resources/_claude/skills/rdd-rename-version/SKILL.md.resource", "Story v3/010: the rename-version Skill of methodology 2.3.0"],
  ["lib/methodology/resources/_claude/skills/rdd-superstory/SKILL.md.resource", "Story v3.1/004: the Superstory Skill of methodology 3.1.0"],
  ["lib/methodology/resources/_claude/skills/rdd-sync-superstory/SKILL.md.resource", "Story v3.1/004: the Superstory sync Skill of methodology 3.1.0"],
  ["lib/studio/dist/page/assets/first-paint.js", "Story v3.1/007: the script of Studio's page that sets the theme before the first picture"],
  ["lib/studio/dist/server/theme/file.js", "Story v3.1/007: the remembered theme, its file, service and messages (slice 3)"],
  ["lib/studio/dist/server/theme/messages.js", "Story v3.1/007: the remembered theme, its file, service and messages (slice 3)"],
  ["lib/studio/dist/server/theme/service.js", "Story v3.1/007: the remembered theme, its file, service and messages (slice 3)"],
  ["lib/studio/dist/server/launcher/stop.js", "Story v2.2/005: Stop Studio from the page (slice 2)"],
  ["lib/studio/dist/launch/dialog.js", "Story v2.2/005: launch and re-entry (slice 3)"],
  ["lib/studio/dist/launch/entry.js", "Story v2.2/005: launch and re-entry (slice 3)"],
  ["lib/studio/dist/launch/host.js", "Story v2.2/005: launch and re-entry (slice 3)"],
  ["lib/studio/dist/launch/main.js", "Story v2.2/005: launch and re-entry (slice 3)"],
  ["lib/studio/dist/launch/messages.js", "Story v2.2/005: launch and re-entry (slice 3)"],
  ["lib/studio/dist/server/launcher/locations.js", "Story v2.2/005: launch and re-entry (slice 3)"],
  ["lib/studio/dist/server/launcher/record.js", "Story v2.2/005: launch and re-entry (slice 3)"],
  ["lib/studio/dist/server/launcher/node-path.js", "Story v2.2/005: the recorded Node.js path (PD-17)"],
  ["lib/studio/dist/server/launcher/png.js", "Story v2.2/005: the uploaded icon (slice 5)"],
  ["lib/studio/dist/server/launcher/recovery.js", "Story v2.2/005: recovery of an interrupted change (slice 6)"],
  ["lib/studio/dist/launch/shim.js", "Story v2.2/005: the launcher (creation, slice 4)"],
  ["lib/studio/dist/server/launcher/assets.js", "Story v2.2/005: the launcher (creation, slice 4)"],
  ["lib/studio/dist/server/launcher/connection.js", "Story v2.2/005: the launcher (creation, slice 4)"],
  ["lib/studio/dist/server/launcher/folder.js", "Story v2.2/005: the launcher (creation, slice 4)"],
  ["lib/studio/dist/server/launcher/name.js", "Story v2.2/005: the launcher (creation, slice 4)"],
  ["lib/studio/dist/server/launcher/native.js", "Story v2.2/005: the launcher (creation, slice 4)"],
  ["lib/studio/dist/server/launcher/native-linux.js", "Story v2.2/005: the launcher (creation, slice 4)"],
  ["lib/studio/dist/server/launcher/native-macos.js", "Story v2.2/005: the launcher (creation, slice 4)"],
  ["lib/studio/dist/server/launcher/service.js", "Story v2.2/005: the launcher (creation, slice 4)"],
  ["lib/studio/dist/server/launcher/state.js", "Story v2.2/005: the launcher (creation, slice 4)"],
  ["lib/studio/dist/server/launcher/tools.js", "Story v2.2/005: the launcher (creation, slice 4)"],
  ["lib/studio/dist/server/launcher/writer.js", "Story v2.2/005: the launcher (creation, slice 4)"],
  ["lib/studio/dist/launcher-assets/bolt.png", "Story v2.2/005: the launcher (a built-in icon, slice 4)"],
  ["lib/studio/dist/launcher-assets/compass.png", "Story v2.2/005: the launcher (a built-in icon, slice 4)"],
  ["lib/studio/dist/launcher-assets/cube.png", "Story v2.2/005: the launcher (a built-in icon, slice 4)"],
  ["lib/studio/dist/launcher-assets/gear.png", "Story v2.2/005: the launcher (a built-in icon, slice 4)"],
  ["lib/studio/dist/launcher-assets/leaf.png", "Story v2.2/005: the launcher (a built-in icon, slice 4)"],
  ["lib/studio/dist/launcher-assets/mountains.png", "Story v2.2/005: the launcher (a built-in icon, slice 4)"],
  ["lib/studio/dist/launcher-assets/plane.png", "Story v2.2/005: the launcher (a built-in icon, slice 4)"],
  ["lib/studio/dist/launcher-assets/studio.png", "Story v2.2/005: the launcher (a built-in icon, slice 4)"],
  ["lib/studio/dist/launcher-assets/wave.png", "Story v2.2/005: the launcher (a built-in icon, slice 4)"],
  ["lib/studio/dist/server/launcher/reentry.js", "Story v2.2/005: launch and re-entry (slice 3)"],
  ["lib/studio/dist/shared/launcher.js", "Story v2.2/005: launch and re-entry (slice 3)"],
  ["lib/core/dist/initialization/linux-file-system.js", "Story v2.2/004: the Linux file-system port of initialization"],
  ["lib/studio/dist/server/flock.js", "Story v2.2/004: the Linux instance lock"],
  ["lib/studio/dist/server/peer.js", "Story v2.2/004: the Linux check of who holds a loopback connection"],
  ["lib/node-pty/prebuilds/linux-arm64/pty.node", "Story v2.2/004 (decision D-2): node-pty's Linux arm64 terminal component"],
  ["lib/node-pty/prebuilds/linux-x64/pty.node", "Story v2.2/004 (decision D-2): node-pty's Linux x64 terminal component"],
  ["lib/studio/dist/server/documents/images.js", "Story v2.4/005: the image check of the document server"],
  ["lib/studio/dist/shared/image-format.js", "Story v2.4/005: the image formats shared by attachments and document images"],
  ["README.md", "The first npm publication: the package page npm shows (Product Owner's decision, 2026-12-22)"],
  ["lib/studio/dist/server/terminal/activity/foreground.js", "Story v3.1.1/003: terminal activity"],
  ["lib/studio/dist/server/terminal/activity/reports.js", "Story v3.1.1/003: terminal activity"],
  ["lib/studio/dist/server/terminal/activity/state.js", "Story v3.1.1/003: terminal activity"],
  ["lib/studio/dist/server/terminal/activity/watcher.js", "Story v3.1.1/003: terminal activity"],
  ["lib/studio/dist/server/settings/word-file.js", "Story v3.2/002: the one file mechanism of the two per-user settings (slice 13)"],
  ["lib/studio/dist/server/mode/file.js", "Story v3.2/002: the remembered mode (slice 13)"],
  ["lib/studio/dist/server/mode/messages.js", "Story v3.2/002: the mode of Studio's page (slice 2)"],
  ["lib/studio/dist/server/mode/service.js", "Story v3.2/002: the mode of Studio's page (slice 2)"],
  ["lib/studio/dist/shared/mode.js", "Story v3.2/002: the mode of Studio's page (slice 2)"],
]);
/**
 * A third-party component whose description a later piece of work changed, with the SHA-256 of the description it approved. Any other wording, and any other
 * field of a third-party component, still fails.
 */
const LATER_SUMMARIES = new Map<string, string>([
  ["node-pty", "3c9d6dab773fe7522b7849551d3921b67e65aa9dcb34a088a3773a935f3364c0"],
  // The first npm publication: the repository README is packaged (Product Owner's decision, 2026-12-22).
  ["package-metadata-and-legal", "48fc2400e45911116bc504bcd8f89f5c9894cdf68cac76f28a7c28dff5080494"],
]);
/** Files of the starting inventory that a later piece of work removed, each an exact path, declared as the additions above are. */
const LATER_REMOVALS = new Map<string, string>([["lib/studio/dist/server/documents/settings.js", "Story v3.1/007: the per-project theme setting is removed (slice 4)"]]);
const pathsOf = (inventory: Inventory): Set<string> => new Set(inventory.components.flatMap((component) => component.entries.map((entry) => entry.path)));
const ownPathsOf = (inventory: Inventory): Set<string> => new Set([...pathsOf(inventory)].filter((item) => !LATER_DECLARATIONS.has(item)));

interface Row {
  slice: string;
  change: string;
  path: string;
  newPath: string;
  module: string;
  reason: string;
}
const rows: Row[] = readFileSync(path.join(folder, "inventory-delta.md"), "utf8")
  .split("\n")
  .filter((line) => /^\| \d+ \| (Added|Removed|Relocated) \|/.test(line))
  .map((line) => {
    const cells = line.split("|").slice(1, -1).map((cell) => cell.trim());
    const strip = (cell: string): string => cell.replace(/^`|`$/g, "");
    return { slice: cells[0] as string, change: cells[1] as string, path: strip(cells[2] as string), newPath: strip(cells[3] as string), module: cells[4] as string, reason: cells[5] as string };
  });

describe("the product inventory against its state at Implement's start (AC-050)", () => {
  it("has a register with rows, from the Story's own record of the starting inventory", () => {
    expect(rows.length).toBeGreaterThan(0);
    expect(pathsOf(start).size).toBe(209);
  });

  it("names a reason and an owning module for every first-party file it adds, removes or relocates", () => {
    for (const row of rows) {
      expect(row.module.length, `${row.path} owner`).toBeGreaterThan(5);
      expect(row.reason.length, `${row.path} reason`).toBeGreaterThan(40);
      if (row.change === "Relocated") expect(row.newPath, row.path).toMatch(/^lib\//);
    }
  });

  it("keeps its list of later declarations exact: each is in the current inventory and not in the starting one", () => {
    for (const item of LATER_DECLARATIONS.keys()) {
      expect(pathsOf(current).has(item), `${item} is declared now`).toBe(true);
      expect(pathsOf(start).has(item), `${item} was not in the starting inventory`).toBe(false);
    }
  });

  it("keeps its list of later removals exact: each was in the starting inventory and is not in the current one", () => {
    for (const item of LATER_REMOVALS.keys()) {
      expect(pathsOf(start).has(item), `${item} was in the starting inventory`).toBe(true);
      expect(pathsOf(current).has(item), `${item} is gone now`).toBe(false);
    }
  });

  it("explains the whole difference: the files added, and the files removed, are exactly the register's", () => {
    const before = pathsOf(start);
    const after = ownPathsOf(current);
    const added = [...after].filter((item) => !before.has(item)).sort();
    const removed = [...before].filter((item) => !after.has(item) && !LATER_REMOVALS.has(item)).sort();
    const addedByRegister = rows.filter((row) => row.change === "Added" || row.change === "Relocated").map((row) => (row.change === "Added" ? row.path : row.newPath)).sort();
    const removedByRegister = rows.filter((row) => row.change === "Removed" || row.change === "Relocated").map((row) => row.path).sort();
    expect(added).toEqual(addedByRegister);
    expect(removed).toEqual(removedByRegister);
    expect(new Set(rows.map((row) => `${row.change} ${row.path}`)).size, "no file twice").toBe(rows.length);
  });

  it("changes nothing third-party, no presentation path and no entry's attributes: only first-party components gain or lose entries", () => {
    const first = new Set(["core", "agents", "studio", "methodology"]);
    const byName = (inventory: Inventory): Map<string, Inventory["components"][number]> => new Map(inventory.components.map((component) => [component.name, component]));
    const was = byName(start);
    const is = byName(current);
    expect([...is.keys()]).toEqual([...was.keys()]);
    for (const [name, component] of is) {
      const before = was.get(name) as Inventory["components"][number];
      if (!first.has(name)) {
        const approved = LATER_SUMMARIES.get(name);
        if (approved !== undefined) expect(createHash("sha256").update(component.summary ?? "", "utf8").digest("hex"), `${name}'s description is the approved one`).toBe(approved);
        const kept = { ...component, entries: component.entries.filter((entry) => !LATER_DECLARATIONS.has(entry.path)), ...(approved === undefined ? {} : { summary: before.summary }) };
        expect(kept, `${name} is unchanged apart from the later declarations`).toEqual(before);
        continue;
      }
      const kept = new Map(before.entries.map((entry) => [entry.path, entry]));
      for (const entry of component.entries) if (kept.has(entry.path)) expect(entry, entry.path).toEqual(kept.get(entry.path));
      const others = (item: Inventory["components"][number]): Record<string, unknown> => Object.fromEntries(Object.entries(item).filter(([key]) => key !== "entries"));
      expect(others(component), `${name}'s other fields`).toEqual(others(before));
    }
    expect([...pathsOf(current)].filter((item) => /presentation/i.test(item))).toEqual([]);
  });

  it("would report a planted difference the register does not explain", () => {
    const planted = new Set(ownPathsOf(current));
    planted.add("lib/core/dist/unexplained.js");
    const before = pathsOf(start);
    const explained = new Set(rows.map((row) => (row.change === "Added" ? row.path : row.newPath)));
    expect([...planted].filter((item) => !before.has(item) && !explained.has(item))).toEqual(["lib/core/dist/unexplained.js"]);
  });
});
