#!/usr/bin/env node
// Story v2/009, plan §7.3: builds a DISPOSABLE SYNTHETIC project for the Product Owner's by-hand scenarios SC-001 to SC-006 (the Ongoing city, its recorded states and the removal of the
// Knowledge window). Test-only: it is not shipped and no automated test runs it. Usage:
//
//   node apps/studio/test/fixtures/ongoing-fixture.mjs <new-or-empty-directory> [--no-contract] [--commands] [--release=world|one|several|unknown] [--search]
//
// `--commands` writes, in place of Story v2/009's knowledge, the small project of Story v2/010's by-hand scenarios SC-001 to SC-006 (the board's Stories, a released version and one whose
// status cannot be read).
//
// `--release=<shape>` writes the versions of Story v2/011's by-hand scenarios: `world` (SC-001: released versions whose latest has the middle number, and one in development),
// `one` (SC-002: one version in development with an unclosed Story, an open Release Blocker and an unreadable Issue row), `several` (SC-003: one released, two in development) and
// `unknown` (SC-005 a: a version with no status and a released one with no date). The integration is given in every shape.
//
// It initializes the directory with the built CLI (`rdd init`, so run `npm run build` first) and then writes the synthetic knowledge below. It REFUSES a directory that is not empty, so it can
// never touch a real project. Unless `--no-contract` is given it ALSO sets this disposable project's manifest to the UNFROZEN methodology 2.2.0, for development only (Story v2/009, FR-029,
// plan 2.4.5): Studio then reads the project's records under the 2.2.0 record contract and says so. Never do this in a real project: when 2.2.0 is frozen with other bytes its `rdd update`
// would answer "already up to date" (plan 2.4.2). With `--no-contract` the project keeps the bundled methodology and Studio shows the structure with no recorded state (SC-006 a).
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync, symlinkSync } from "node:fs";
import console from "node:console";
import os from "node:os";
import path from "node:path";
import process from "node:process";
import { fileURLToPath } from "node:url";
import { installFixtureAgent } from "./agent/install.mjs";

const args = process.argv.slice(2);
const noContract = args.includes("--no-contract");
const commands = args.includes("--commands");
const release = args.find((arg) => arg.startsWith("--release="))?.slice("--release=".length);
if (release !== undefined && !["world", "one", "several", "unknown"].includes(release)) {
  console.error(`unknown release shape: ${release}`);
  process.exit(2);
}
const target = args.find((arg) => !arg.startsWith("--"));
if (target === undefined) {
  console.error("usage: node apps/studio/test/fixtures/ongoing-fixture.mjs <new-or-empty-directory> [--no-contract] [--commands]");
  process.exit(2);
}
const root = path.resolve(target);
if (existsSync(root) && readdirSync(root).length > 0) {
  console.error(`refusing: ${root} is not empty`);
  process.exit(2);
}
mkdirSync(root, { recursive: true });

const here = path.dirname(fileURLToPath(import.meta.url));
const cli = path.resolve(here, "../../../cli/bin/rdd.js");
// With the claude-code integration (Story v2/010): its Skills are what make the commands available. Installing needs no agent and runs none.
const init = spawnSync(process.execPath, [cli, "--cwd", root, "init", "--agent", "claude-code"], { encoding: "utf8" });
if (init.status !== 0) {
  console.error(`rdd init failed (exit ${init.status}); run \`npm run build\` first.\n${init.stdout}${init.stderr}`);
  process.exit(1);
}
// Every shape below writes its own versions, so the first version `rdd init` registers in an empty directory is removed.
rmSync(path.join(root, "knowledge", "ongoing", "v1"), { recursive: true, force: true });
if (!noContract) {
  const manifestPath = path.join(root, ".rdd", "manifest.json");
  const manifest = JSON.parse(readFileSync(manifestPath, "utf8"));
  manifest.methodologyVersion = "2.2.0";
  writeFileSync(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`);
  console.log("NOTE: this disposable project declares the UNFROZEN methodology 2.2.0, for development only. Never do this in a real project.");
}

const write = (relative, text) => {
  const file = path.join(root, ...relative.split("/"));
  mkdirSync(path.dirname(file), { recursive: true });
  writeFileSync(file, text);
};
const ongoing = (relative, text) => write(`knowledge/ongoing/${relative}`, text);

const LABELS = ["1. Specify", "2. Plan", "3. Sandbox", "4. Tasks", "5. Implement", "6. Reconcile"];
const hub = (name, states) =>
  ["# " + name, "", `- **Name:** ${name} (a synthetic Story)`, "- **Version:** v2", "", "## Stages", "", "| Stage | Status | Artifact |", "|---|---|---|", ...LABELS.map((label, i) => `| ${label} | ${states[i] ?? "Not Started"} | [x.md](./x.md) |`), "", "## Key Decisions", "", "- Nothing here is real.", ""].join("\n");
const versionHub = (status, released) =>
  ["# Version", "", `- **Status:** ${status}`, "- **Base Version:** —", "- **Created:** 2026-12-01", `- **Released:** ${released}`, "", "## Stories", "", "| Story | Status |", "|---|---|", ""].join("\n");
const registry = (prefix, rows) => ["# Registry", "", "| ID | Summary | Status | Evidence |", "|---|---|---|---|", ...rows.map(([n, status]) => `| ${prefix}-${String(n).padStart(3, "0")} | a synthetic row | ${status} | none |`), ""].join("\n");
const tasks = (checked, sub = false) => ["# Tasks", "", "## Slice List", "", ...checked.flatMap((done, i) => [`- [${done ? "x" : " "}] **${i + 1}. Slice ${i + 1}**`, ...(sub ? [`  - [${i % 2 ? " " : "x"}] **${i + 1}.1 A sub-slice that never counts**`] : [])]), "", "## Coverage", ""].join("\n");
const doc = (title) => `# ${title}\n\nA synthetic document. Nothing here is real.\n`;

const DONE = ["Completed", "Completed", "Skipped", "Completed", "Completed", "Completed"];
const story = (version, name, states, taskList) => {
  const base = `${version}/stories/${name}`;
  ongoing(`${base}/${name}.md`, hub(name, states));
  ongoing(`${base}/01-spec.md`, doc("Specification"));
  ongoing(`${base}/02-plan.md`, doc("Plan"));
  if (taskList !== undefined) ongoing(`${base}/03-tasks.md`, taskList);
  ongoing(`${base}/03-implementation-log.md`, doc("Implementation log"));
  ongoing(`${base}/04-reconcile.md`, doc("Reconciliation"));
};

const OPEN = ["Completed", "Completed", "Skipped", "Completed", "In Progress", "Not Started"];
const version = (name, status, released) => ongoing(`${name}/${name}.md`, versionHub(status, released));

if (release === "world") {
  // Story v2/011, SC-001: the latest release is v9, which has neither the highest number nor the lowest.
  version("v1", "Released", "2026-11-02");
  story("v1", "001-first", DONE, tasks([true, true]));
  version("v9", "Released", "2026-12-01");
  story("v9", "001-ninth", DONE, tasks([true]));
  version("v10", "Released", "2026-11-20");
  story("v10", "001-tenth", DONE, tasks([true]));
  version("v11", "In Development", "—");
  story("v11", "001-a", OPEN, tasks([true, false]));
  // the redrawn objects (SC-001, step 2): every document and folder that has a drawing of its own
  ongoing("v11/stories/001-a/02b-sandbox-notes.md", doc("Sandbox notes"));
  ongoing("v11/ISSUES.md", registry("Q", [[1, "Open"], [2, "Open"], [3, "Open"], [4, "Resolved"]]));
  ongoing("v11/RELEASE-BLOCKERS.md", registry("RB", [[1, "Open"], [2, "Open"], [3, "Resolved"]]));
  story("v11", "002-a-very-long-story-name-that-keeps-going-past-the-fifty-limit", OPEN, tasks([true]));
  story("v11", "003-fourteen-slices", ["Completed", "Completed", "Skipped", "Completed", "In Progress", "Not Started"], tasks(Array.from({ length: 14 }, (_, i) => i < 9)));
  ongoing("v11/fixes/P-007-breadcrumb-overflow/01-problem.md", doc("Problem"));
} else if (release === "one") {
  version("v2", "In Development", "—");
  story("v2", "001-finished", DONE, tasks([true, true]));
  story("v2", "002-under-way", OPEN, tasks([true, false]));
  ongoing("v2/RELEASE-BLOCKERS.md", registry("RB", [[1, "Open"], [2, "Resolved"]]));
  ongoing("v2/ISSUES.md", registry("Q", [[1, "Open"], [2, "Open"], [3, "Nobody knows"]]));
} else if (release === "several") {
  version("v3", "Released", "2026-12-20");
  story("v3", "001-third", DONE, tasks([true]));
  for (const name of ["v4", "v5"]) {
    version(name, "In Development", "—");
    story(name, "001-x", OPEN, tasks([true, false]));
  }
} else if (release === "unknown") {
  ongoing("v7/v7.md", versionHub("In Development", "—").replace("- **Status:** In Development\n", ""));
  story("v7", "001-unrecorded", OPEN);
  version("v8", "Released", "—");
  story("v8", "001-eighth", DONE, tasks([true]));
} else if (commands) {
  // Story v2/010: the Stories its by-hand scenarios name.
  const NOT_STARTED = ["Completed", "Not Started", "Not Started", "Not Started", "Not Started", "Not Started"];
  ongoing("v1/v1.md", versionHub("Released", "2026-11-30"));
  story("v1", "001-first", DONE, tasks([true, true]));
  ongoing("v2/v2.md", versionHub("In Development", "—"));
  ongoing("v2/ISSUES.md", registry("Q", [[1, "Open"]]));
  story("v2", "001-finished", DONE, tasks([true, true]));
  story("v2", "003-export-reports", NOT_STARTED);
  story("v2", "005-awaiting-approval", ["Awaiting Approval", "Not Started", "Not Started", "Not Started", "Not Started", "Not Started"]);
  // a hand-edited hub no path of the methodology produces: Tasks Completed while Plan is Not Started
  story("v2", "006-out-of-order", ["Completed", "Not Started", "Not Started", "Completed", "Not Started", "Not Started"], tasks([false]));
  story("v2", "007-implementing", ["Completed", "Completed", "Completed", "Completed", "In Progress", "Not Started"], tasks([true, false]));
  ongoing("v2/fixes/Q-001-first-fix/01-problem.md", doc("Problem"));
  // v3: its status is recorded twice, so it cannot be read
  ongoing("v3/v3.md", versionHub("In Development", "—").replace("- **Status:** In Development", "- **Status:** In Development\n- **Status:** In Development"));
  story("v3", "001-unknown", NOT_STARTED);
} else {
// v1: released; v2: in development (the current version)
  ongoing("v1/v1.md", versionHub("Released", "2026-11-30"));
  ongoing("v1/ISSUES.md", registry("Q", [[1, "Resolved"], [2, "Open"], [3, "Known Behavior"]]));
  ongoing("v1/RELEASE-BLOCKERS.md", registry("RB", [[1, "Resolved"]]));
  story("v1", "001-first", DONE, tasks([true, true, true]));
  story("v1", "002-second", DONE, tasks([true, true]));
  
  ongoing("v2/v2.md", versionHub("In Development", "—"));
  ongoing("v2/ISSUES.md", registry("Q", [[1, "Open"], [2, "Open"], [3, "Resolved"], [4, "Known Behavior"], [5, "Resolved"]]));
  ongoing("v2/RELEASE-BLOCKERS.md", registry("RB", [[1, "Open"], [2, "Resolved"]]));
  ongoing("v2/stories/000-migration/000-migration.md", ["# 000-migration", "", "- **Name:** Migration", "- **Version:** v2", "- **Closure:** Not Closed", "", "## Stages", "", "| Stage | Status | Record |", "|---|---|---|", "| M0 Preflight and registration | Completed | x |", "| M1 Charter | Not Started | x |", "| M2 Discovery | Not Started | x |", "| M3 Knowledge architecture | Not Started | x |", "| M4 to M6 Units | Not Started | x |", "| M7 Completion | Not Started | x |", ""].join("\n"));
  ongoing("v2/stories/000-migration/charter.md", doc("Charter"));
  story("v2", "001-finished", DONE, tasks([true, true, true, true]));
  story("v2", "002-planning", ["Completed", "Completed", "Skipped", "In Progress", "Not Started", "Not Started"], tasks([true, false, false]));
  // a non-monotonic record: Tasks completed while Plan is back in progress; drawn exactly as recorded
  story("v2", "003-non-monotonic", ["Completed", "In Progress", "Skipped", "Completed", "Not Started", "Not Started"], tasks([true, true, false]));
  story("v2", "004-awaiting", ["Completed", "Completed", "Skipped", "Completed", "Completed", "Awaiting Approval"], tasks([true, true, true]));
  // five parent slices: 1, 2 and 4 checked, with sub-slices that never count (SC-002)
  story("v2", "005-five-slices", ["Completed", "Completed", "Skipped", "Completed", "In Progress", "Not Started"], tasks([true, true, false, true, false], true));
  ongoing("v2/stories/005-five-slices/02b-sandbox-notes.md", doc("Sandbox notes"));
  // twenty parent slices: 1 to 19 checked, 20 not: the 15th row stands for slices 15 to 20 and is not ticked until slice 20 is checked (SC-002)
  story("v2", "006-twenty-slices", ["Completed", "Completed", "In Progress", "In Progress", "Not Started", "Not Started"], tasks(Array.from({ length: 20 }, (_, i) => i < 19)));
  // a hub that cannot be read: its `## Stages` section appears twice (ambiguous): every object of the Story is neutral
  story("v2", "007-broken-hub", DONE, tasks([true]));
  ongoing("v2/stories/007-broken-hub/007-broken-hub.md", hub("007-broken-hub", DONE) + "\n## Stages\n\n| Stage | Status |\n|---|---|\n| 1. Specify | Completed |\n");
  // a task list that cannot be read: a plain unchecked item (invalid): the station has no rows
  story("v2", "008-broken-tasks", DONE, ["# Tasks", "", "## Slice List", "", "- [x] **1. One**", "- [ ] A plain item, not a parent slice", "", "## Coverage", ""].join("\n"));
  // a Story folder with no hub at all
  ongoing("v2/stories/009-no-hub/01-spec.md", doc("Specification"));
  // not Stories: a stray folder and a stray file in `stories/`
  ongoing("v2/stories/scratch/idea.md", doc("An idea"));
  ongoing("v2/stories/NOTES.txt", "not a Story\n");
  ongoing("v2/fixes/Q-007-first-fix/01-problem.md", doc("Problem"));
  ongoing("v2/fixes/Q-007-first-fix/02-fix.md", doc("Fix"));
  ongoing("v2/fixes/Q-009-second-fix/01-problem.md", doc("Problem"));
  ongoing("v2/scratch/todo.md", doc("A stray folder inside a version"));
  ongoing("CHANGELOG.txt", "a stray file in Ongoing\n");
}

// a small Fundamental city
write("knowledge/fundamental/README.md", doc("Fundamental"));
for (let i = 0; i < 4; i++) write(`knowledge/fundamental/product/p${i}.md`, doc(`Product ${i}`));
write("knowledge/fundamental/technical/t0.md", doc("Technical"));
write("knowledge/fundamental/technical/studio/s0.md", doc("Studio"));
write("knowledge/fundamental/show-runners/README.md", doc("Show-Runners"));

// `--search` adds what Story v2/011's SC-008 searches for: a document outside both cities, a Story folder and a document with "export" in their names, the word inside a plan, equal names
// in different folders, and what must never be found: a protected name, a link that leaves the project and a document over 1 MiB.
if (args.includes("--search")) {
  write("knowledge/GLOSSARY.md", "# Glossary\n\nTerms used across the project.\n");
  write("knowledge/fundamental/product/export.md", "# Export\n\nWhat leaves the product.\n");
  write("knowledge/fundamental/technical/export-reports/notes.md", "# Notes\n\nA second folder of the same name.\n");
  write("knowledge/ongoing/v2/stories/010-export-reports/010-export-reports.md", "# Export reports\n");
  write("knowledge/ongoing/v2/stories/010-export-reports/02-plan.md", "# Plan\n\nThe nightly job will export the ledger.\nAn export may be repeated.\n");
  write("knowledge/.env", "NOTE=export\n");
  write("knowledge/fundamental/huge.md", `export\n${"x".repeat(1024 * 1024)}`);
  const beyond = mkdtempSync(path.join(os.tmpdir(), "rdd-search-outside-"));
  writeFileSync(path.join(beyond, "outside.md"), "export, from outside the project\n");
  symlinkSync(path.join(beyond, "outside.md"), path.join(root, "knowledge", "fundamental", "outside.md"));
}

const cliPath = cli;
console.log(`\nSynthetic project written to ${root}${noContract ? " (bundled methodology, no record contract)" : " (declares the unfrozen 2.2.0)"}.`);
// The fixture agent (Story v2/010, NFR-6): outside the project, in a temporary directory of its own. It is not a real agent.
const fixtureBin = path.join(mkdtempSync(path.join(os.tmpdir(), "rdd-fixture-agent-")), "bin");
installFixtureAgent(fixtureBin);
console.log(`Fixture agent directory (put it FIRST on PATH; it holds the only \`claude\` a scenario may use):\n\n  ${fixtureBin}\n`);
console.log(`Launch Studio (after \`npm run build\`):\n\n  node ${cliPath} --cwd ${root} studio\n`);
