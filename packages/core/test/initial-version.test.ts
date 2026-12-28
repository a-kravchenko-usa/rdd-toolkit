// Story v2/013: the first version of a new empty project. Scenarios SC-002, SC-003 (injected faults), SC-005 and SC-006 of the
// Story's plan, with its unit, guard, records and access-bound checks.
import { chmodSync, existsSync, lstatSync, mkdirSync, readFileSync, readdirSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it, vi } from "vitest";
import { cleanRunOperations, errno, instrument, isRoot, names, recording, snapshot, tempDir, write } from "./initialization-helpers.js";
import { PROJECT_MANIFEST_PATH } from "./initialization-manifest.js";
import { getMethodologyVersion, readProjectRecords } from "../src/index.js";
import type { InitializationIntegration, InitializationRequest, InitializationResult } from "../src/index.js";
import { runInitialization } from "../src/initialization/engine.js";
import { INITIAL_VERSION_METHODOLOGY, examineInitialVersion, hubBytes, isCalendarDay } from "../src/initialization/initial-version.js";
import { createListings } from "../src/initialization/plan.js";
import { createProjectFileSystem } from "../src/initialization/project-file-system.js";
import type { ProjectFileSystem } from "../src/initialization/project-file-system.js";

vi.setConfig({ testTimeout: 60_000 });

const DAY = "2026-12-15";
const LATER = "2026-12-20";
const V1 = "knowledge/ongoing/v1";
const HUB = `${V1}/v1.md`;
const ISSUES = `${V1}/ISSUES.md`;
const BLOCKERS = `${V1}/RELEASE-BLOCKERS.md`;

const hubText = (day: string): string => `# Version v1

- **Status:** In Development
- **Base Version:** —
- **Created:** ${day}
- **Released:** —

## Stories

| Story | Status |
|---|---|
`;
const issuesText = `# Issues — v1

| ID | Summary | Status | Evidence |
|---|---|---|---|
`;
const blockersText = `# Release Blockers — v1

| ID | Summary | Status | Evidence |
|---|---|---|---|
`;

/** `null` is a request without the option. */
const request = (root: string, day: string | null = DAY, extra: Partial<InitializationRequest> = {}): InitializationRequest => ({
  root,
  toolkitVersion: "0.0.0",
  ...(day === null ? {} : { initialVersion: { created: day } }),
  ...extra,
});
const init = (root: string, day: string | null = DAY, extra: Partial<InitializationRequest> = {}): Promise<InitializationResult> =>
  runInitialization(request(root, day, extra), createProjectFileSystem(root));
const read = (root: string, relative: string): string => readFileSync(path.join(root, ...relative.split("/")), "utf8");
const exists = (root: string, relative: string): boolean => existsSync(path.join(root, ...relative.split("/")));
const directory = (root: string, relative: string): void => void mkdirSync(path.join(root, ...relative.split("/")), { recursive: true });

const KEEP = `${V1}/stories/.gitkeep`;
const FUNDAMENTAL = "knowledge/fundamental";
const FUNDAMENTAL_KEEP = `${FUNDAMENTAL}/.gitkeep`;

/** The states an interrupted run can leave at the version's path, built by hand (and a version of a Toolkit before the hidden file, Issue Q-030). */
const STATES: Array<[string, (root: string) => void]> = [
  ["absent", () => undefined],
  ["empty", (root) => directory(root, V1)],
  ["stories only", (root) => directory(root, `${V1}/stories`)],
  [
    "one registry",
    (root) => {
      directory(root, `${V1}/stories`);
      write(root, ISSUES, issuesText);
    },
  ],
  [
    "both registries",
    (root) => {
      directory(root, `${V1}/stories`);
      write(root, ISSUES, issuesText);
      write(root, BLOCKERS, blockersText);
    },
  ],
  [
    "both registries and the keep",
    (root) => {
      directory(root, `${V1}/stories`);
      write(root, ISSUES, issuesText);
      write(root, BLOCKERS, blockersText);
      write(root, KEEP, "");
    },
  ],
  [
    "complete without the keep",
    (root) => {
      directory(root, `${V1}/stories`);
      write(root, ISSUES, issuesText);
      write(root, BLOCKERS, blockersText);
      write(root, HUB, hubText("2026-11-30"));
    },
  ],
  [
    "complete",
    (root) => {
      directory(root, `${V1}/stories`);
      write(root, ISSUES, issuesText);
      write(root, BLOCKERS, blockersText);
      write(root, KEEP, "");
      write(root, HUB, hubText("2026-11-30"));
    },
  ],
];
const stateNamed = (name: string): ((root: string) => void) => {
  const found = STATES.find(([candidate]) => candidate === name);
  if (found === undefined) throw new Error(`no state named ${name}`);
  return found[1];
};

function expectCompleteVersion(root: string, day: string): void {
  expect(readdirSync(path.join(root, ...V1.split("/"))).sort()).toEqual(["ISSUES.md", "RELEASE-BLOCKERS.md", "stories", "v1.md"]);
  // the hidden file that holds `stories/` where Git keeps no empty folder: nothing else, and empty
  expect(readdirSync(path.join(root, ...V1.split("/"), "stories"))).toEqual([".gitkeep"]);
  expect(read(root, KEEP)).toBe("");
  expect(read(root, FUNDAMENTAL_KEEP)).toBe("");
  expect(read(root, ISSUES)).toBe(issuesText);
  expect(read(root, BLOCKERS)).toBe(blockersText);
  expect(read(root, HUB)).toBe(hubText(day));
}

describe("the seed (FR-004, FR-005, PD-2, PD-3)", () => {
  it("is pinned to the methodology version the Toolkit bundles: a bump must revisit the form", async () => {
    expect(await getMethodologyVersion()).toBe(INITIAL_VERSION_METHODOLOGY);
  });

  it("writes the hub with the given day as its only variable", () => {
    expect(new TextDecoder().decode(hubBytes(DAY))).toBe(hubText(DAY));
    expect(new TextDecoder().decode(hubBytes(LATER))).toBe(hubText(LATER));
  });

  it.each(["2026-12-15", "2024-02-29", "2000-02-29", "2026-01-31", "2026-04-30"])("accepts the calendar day %s", (day) => {
    expect(isCalendarDay(day)).toBe(true);
  });

  it.each(["2026-13-40", "2026-00-10", "2026-12-00", "2026-02-29", "1900-02-29", "2026-04-31", "2026-1-5", "26-12-15", "2026-12-15\n", " 2026-12-15", "", "today"])("refuses %j", (day) => {
    expect(isCalendarDay(day)).toBe(false);
  });

  it("refuses a request whose day is not a calendar day, before anything is read or written", async () => {
    const root = tempDir();
    const { fileSystem, calls } = recording(createProjectFileSystem(root));
    await expect(runInitialization(request(root, "2026-13-40"), fileSystem)).rejects.toThrow("initialVersion.created must be a calendar day");
    expect([...calls.listNames, ...calls.inspect]).toEqual([]);
    expect(snapshot(root)).toEqual([]);
  });
});

describe("state recognition", () => {
  const classify = (root: string) => {
    const fileSystem = createProjectFileSystem(root);
    return examineInitialVersion(fileSystem, createListings(fileSystem));
  };
  const expected: Record<string, unknown> = {
    absent: { kind: "absent" },
    empty: { kind: "empty" },
    "stories only": { kind: "incomplete", registries: 0, keep: false },
    "one registry": { kind: "incomplete", registries: 1, keep: false },
    "both registries": { kind: "incomplete", registries: 2, keep: false },
    "both registries and the keep": { kind: "incomplete", registries: 2, keep: true },
    "complete without the keep": { kind: "complete", hub: new TextEncoder().encode(hubText("2026-11-30")), keep: false },
    complete: { kind: "complete", hub: new TextEncoder().encode(hubText("2026-11-30")), keep: true },
  };
  for (const [name, build] of STATES) {
    it(name, async () => {
      const root = tempDir();
      build(root);
      const state = await classify(root);
      expect(state.kind === "complete" ? { kind: state.kind, hub: new Uint8Array(state.hub), keep: state.keep } : state).toEqual(expected[name]);
    });
  }

  it("ignores hidden names inside the folder and inside stories/", async () => {
    const root = tempDir();
    stateNamed("complete")(root);
    write(root, `${V1}/.DS_Store`, "finder");
    write(root, `${V1}/stories/.DS_Store`, "finder");
    expect((await classify(root)).kind).toBe("complete");
  });

  it("takes the hidden file that holds stories/ only when it is empty (Q-030)", async () => {
    const root = tempDir();
    stateNamed("complete")(root);
    expect((await classify(root)).kind).toBe("complete");
    write(root, KEEP, "mine\n");
    expect((await classify(root)).kind).toBe("foreign");
  });
});

describe("a new empty project (FR-001, FR-002, FR-004, FR-007)", () => {
  it("previews the six entries and the registration, and writes nothing", async () => {
    const root = tempDir();
    const result = await init(root, DAY, { dryRun: true });
    expect(result.status).toBe("previewed");
    if (result.status !== "previewed") return;
    expect(result.initialVersion).toBe("v1");
    expect(result.plan.filter((e) => e.path.startsWith(V1)).map((e) => [e.path, e.action])).toEqual([
      [V1, "create"],
      [ISSUES, "create"],
      [BLOCKERS, "create"],
      [`${V1}/stories`, "create"],
      [KEEP, "create"],
      [HUB, "create"],
    ]);
    expect(snapshot(root)).toEqual([]);
  });

  it("creates the version and names none of it in the manifest", async () => {
    const root = tempDir();
    const result = await init(root);
    expect(result).toMatchObject({ status: "initialized", initialVersion: "v1" });
    expectCompleteVersion(root, DAY);
    expect(read(root, PROJECT_MANIFEST_PATH)).not.toContain("ongoing");
  });

  it("writes the same manifest as a run without the option", async () => {
    const [plain, registered] = [tempDir(), tempDir()];
    await init(plain, null);
    await init(registered);
    expect(read(registered, PROJECT_MANIFEST_PATH)).toBe(read(plain, PROJECT_MANIFEST_PATH));
  });

  it("does nothing about versions without the option", async () => {
    const root = tempDir();
    const result = await init(root, null);
    expect(result.status).toBe("initialized");
    expect(result).not.toHaveProperty("initialVersion");
    expect(readdirSync(path.join(root, "knowledge", "ongoing"))).toEqual([]);
  });

  it("registers in a directory that holds only hidden entries, and leaves them as they were", async () => {
    const root = tempDir();
    write(root, ".git/HEAD", "ref: refs/heads/main");
    write(root, ".gitignore", "node_modules\n");
    const before = snapshot(root);
    expect(await init(root)).toMatchObject({ status: "initialized", initialVersion: "v1" });
    for (const line of before) expect(snapshot(root)).toContain(line);
  });

  it("registers when the knowledge folders already exist and are empty", async () => {
    const root = tempDir();
    directory(root, "knowledge/fundamental");
    directory(root, "knowledge/ongoing");
    expect(await init(root)).toMatchObject({ status: "initialized", initialVersion: "v1" });
    expectCompleteVersion(root, DAY);
  });

  it("registers with an integration, whose own visible entries count as installed", async () => {
    const root = tempDir();
    const integration: InitializationIntegration = { id: "test-agent", directories: [], files: [{ path: "CLAUDE.md", kind: "template", content: new TextEncoder().encode("pointer\n") }] };
    write(root, "CLAUDE.md", "pointer\n");
    expect(await init(root, DAY, { integrations: [integration] })).toMatchObject({ status: "initialized", initialVersion: "v1" });
    expectCompleteVersion(root, DAY);
  });

  for (const [name, build] of STATES) {
    it(`completes a version found in the state "${name}", replacing nothing`, async () => {
      const root = tempDir();
      build(root);
      const files = snapshot(root).filter((line) => line.split("|")[1] === "f");
      expect(await init(root, LATER)).toMatchObject({ status: "initialized", initialVersion: "v1" });
      expectCompleteVersion(root, name.startsWith("complete") ? "2026-11-30" : LATER);
      for (const line of files) expect(snapshot(root)).toContain(line);
    });
  }
});

// Issue Q-030: the hidden placeholder of knowledge/fundamental/. It is planned when the run creates the folder or finds it empty, and never beside anything of the user's.
describe("the placeholder of knowledge/fundamental/ (Q-030)", () => {
  const plannedKeep = async (root: string, dryRun = true): Promise<string | undefined> => {
    const result = await init(root, DAY, { dryRun });
    if (result.status !== "previewed" && result.status !== "refused") throw new Error(result.status);
    return result.plan.find((entry) => entry.path === FUNDAMENTAL_KEEP)?.action;
  };

  it("is created, empty, in a new empty project, and in a project that is not new when the folder is not there", async () => {
    for (const build of [() => undefined, (root: string) => write(root, "README.md", "# Mine\n"), (root: string) => write(root, "src/app.ts", "export {};\n")]) {
      const root = tempDir();
      build(root);
      expect(await plannedKeep(root)).toBe("create");
      expect(await init(root, DAY)).toMatchObject({ status: "initialized" });
      expect(read(root, FUNDAMENTAL_KEEP)).toBe("");
      expect(readdirSync(path.join(root, ...FUNDAMENTAL.split("/")))).toEqual([".gitkeep"]);
    }
  });

  it("is created in a folder that exists and is empty", async () => {
    const root = tempDir();
    directory(root, FUNDAMENTAL);
    await init(root);
    expect(read(root, FUNDAMENTAL_KEEP)).toBe("");
  });

  it("is never planned beside anything of the user's, and changes nothing there", async () => {
    const root = tempDir();
    write(root, `${FUNDAMENTAL}/product.md`, "mine\n");
    expect(await plannedKeep(root)).toBeUndefined();
    const before = snapshot(root).filter((line) => line.startsWith(FUNDAMENTAL));
    expect((await init(root, DAY)).status).toBe("initialized");
    expect(snapshot(root).filter((line) => line.startsWith(FUNDAMENTAL))).toEqual(before);
    expect(exists(root, FUNDAMENTAL_KEEP)).toBe(false);
  });

  // Issue Q-076: a hidden file of the user's is content too, and Git keeps the folder for it
  it("is not added beside a hidden file of the user's, in either folder, and is added beside what the Finder leaves", async () => {
    for (const [name, added] of [[".notes", false], [".DS_Store", true]] as const) {
      const root = tempDir();
      stateNamed("complete")(root);
      rmSync(path.join(root, ...KEEP.split("/")), { force: true });
      directory(root, FUNDAMENTAL);
      write(root, `${FUNDAMENTAL}/${name}`, "mine");
      write(root, `${V1}/stories/${name}`, "mine");
      expect(await init(root, LATER), name).toMatchObject({ status: "initialized" });
      expect([exists(root, FUNDAMENTAL_KEEP), exists(root, KEEP)], name).toEqual([added, added]);
      expect(read(root, `${FUNDAMENTAL}/${name}`)).toBe("mine");
    }
  });

  it("does not come back in a folder that has content, when the manifest is gone and init runs again", async () => {
    const root = tempDir();
    await init(root, DAY);
    for (const file of [FUNDAMENTAL_KEEP, KEEP, PROJECT_MANIFEST_PATH]) rmSync(path.join(root, ...file.split("/")));
    write(root, `${FUNDAMENTAL}/product.md`, "mine\n");
    write(root, `${V1}/stories/001-first/001-first.md`, "mine\n");
    await init(root, LATER);
    expect([exists(root, FUNDAMENTAL_KEEP), exists(root, KEEP)]).toEqual([false, false]);
  });

  it("takes an empty one that is already there as its own, and a rerun after an interruption leaves it unchanged", async () => {
    const root = tempDir();
    write(root, FUNDAMENTAL_KEEP, "");
    expect(await plannedKeep(root)).toBe("unchanged");
    expect(await init(root, DAY)).toMatchObject({ status: "initialized", initialVersion: "v1" });
  });

  it("does not take one that holds anything: it is the user's, is left as it is, and the project is not new and empty", async () => {
    const root = tempDir();
    write(root, FUNDAMENTAL_KEEP, "mine\n");
    expect(await plannedKeep(root)).toBeUndefined();
    const result = await init(root, DAY);
    expect(result.status).toBe("initialized");
    expect(result).not.toHaveProperty("initialVersion");
    expect(read(root, FUNDAMENTAL_KEEP)).toBe("mine\n");
    expect(exists(root, V1)).toBe(false);
  });

  it("does not make a project that already has a visible folder in knowledge/ongoing/ count as new, with or without it", async () => {
    const root = tempDir();
    write(root, FUNDAMENTAL_KEEP, "");
    write(root, "knowledge/ongoing/v7/v7.md", "mine\n");
    const result = await init(root, DAY);
    expect(result).not.toHaveProperty("initialVersion");
  });
});

describe("the interrupted-run states and the placeholder of knowledge/fundamental/ (Q-030)", () => {
  it("leaves the placeholder where an interrupted run put it", async () => {
    const root = tempDir();
    write(root, FUNDAMENTAL_KEEP, "");
    stateNamed("both registries")(root);
    expect(await init(root, LATER)).toMatchObject({ status: "initialized", initialVersion: "v1" });
    expectCompleteVersion(root, LATER);
  });
});

describe("records (FR-006)", () => {
  it("reads as one version v1, In Development, without base, Stories, Issues or Release Blockers, and without a record warning", async () => {
    const root = tempDir();
    await init(root);
    const records = await readProjectRecords({ root });
    expect(records.status).toBe("read");
    if (records.status !== "read") return;
    expect(records.issues).toEqual([]);
    expect(records.versions).toHaveLength(1);
    const [version] = records.versions;
    expect(version?.folder).toBe("v1");
    expect(version?.hub.status).toEqual({ kind: "value", value: "In Development" });
    expect(version?.hub.baseVersion).toEqual({ kind: "value", value: null });
    expect(version?.hub.created).toEqual({ kind: "value", value: DAY });
    expect(version?.hub.releasedOn).toEqual({ kind: "value", value: null });
    expect(version?.hub.stories).toEqual({ kind: "value", value: [] });
    expect(version?.issueRegistry.rows).toEqual({ kind: "value", value: [] });
    expect(version?.releaseBlockerRegistry.rows).toEqual({ kind: "value", value: [] });
    expect(version?.stories).toEqual([]);
  });
});

describe("an initialized project is never touched (FR-010)", () => {
  it("changes nothing on a rerun, after the version was edited and after it was deleted", async () => {
    const root = tempDir();
    await init(root);
    write(root, ISSUES, "edited by the user\n");
    let before = snapshot(root);
    expect((await init(root, LATER)).status).toBe("already-initialized");
    expect(snapshot(root)).toEqual(before);

    rmSync(path.join(root, "knowledge", "ongoing"), { recursive: true });
    before = snapshot(root);
    expect((await init(root, LATER)).status).toBe("already-initialized");
    expect(snapshot(root)).toEqual(before);
  });
});

/** Names, types and file contents below `root`: what "the same result" means for two separate runs. */
function contents(root: string): string[] {
  return names(root).map((name) => (name.endsWith("/") || lstatSync(path.join(root, ...name.split("/"))).isSymbolicLink() ? name : `${name}|${read(root, name)}`));
}
const withoutRoot = (result: InitializationResult): unknown => ({ ...result, root: "<root>" });

describe("SC-002: a project that is not new and empty gets exactly what it got before (FR-014, FR-015)", () => {
  const rows: Array<[string, (root: string) => void]> = [
    ["a source file", (root) => write(root, "main.ts", "export {};\n")],
    ["README.md only", (root) => write(root, "README.md", "# Mine\n")],
    ["a src/ folder", (root) => write(root, "src/app.ts", "export {};\n")],
    ["an rdd-preparation/ folder", (root) => write(root, "rdd-preparation/RECORD.md", "# Preparation record\n")],
    ["a visible file in knowledge/", (root) => write(root, "knowledge/notes.md", "mine\n")],
    ["a visible file in knowledge/fundamental/", (root) => write(root, "knowledge/fundamental/product.md", "mine\n")],
    ["another version", (root) => write(root, "knowledge/ongoing/v7/v7.md", "mine\n")],
    ["a loose visible file in knowledge/ongoing/", (root) => write(root, "knowledge/ongoing/notes.txt", "mine\n")],
    ["knowledge/ongoing/V1/", (root) => write(root, "knowledge/ongoing/V1/V1.md", "mine\n")],
    [
      "an empty v1/ beside a README",
      (root) => {
        stateNamed("empty")(root);
        write(root, "README.md", "# Mine\n");
      },
    ],
    [
      "a complete v1 beside a README",
      (root) => {
        stateNamed("complete")(root);
        write(root, "README.md", "# Mine\n");
      },
    ],
  ];
  for (const [name, build] of rows) {
    for (const dryRun of [false, true]) {
      it(`${name}${dryRun ? " (preview)" : ""}`, async () => {
        const [without, withOption] = [tempDir(), tempDir()];
        build(without);
        build(withOption);
        const expected = await init(without, null, { dryRun });
        const actual = await init(withOption, DAY, { dryRun });
        expect(withoutRoot(actual)).toEqual(withoutRoot(expected));
        expect(contents(withOption)).toEqual(contents(without));
      });
    }
  }
});

describe("what cannot be examined gets no version (FR-003)", () => {
  for (const area of ["knowledge", "knowledge/fundamental", "knowledge/ongoing"]) {
    it(`${area}/ cannot be listed`, async () => {
      const root = tempDir();
      directory(root, "knowledge/fundamental");
      directory(root, "knowledge/ongoing");
      const inner = createProjectFileSystem(root);
      const fileSystem: ProjectFileSystem = { ...inner, listNames: (p) => (p === area ? Promise.reject(errno("EACCES")) : inner.listNames(p)) };
      const result = await runInitialization(request(root), fileSystem);
      expect(result).not.toHaveProperty("initialVersion");
      expect(exists(root, V1)).toBe(false);
    });
  }
});

describe("SC-005: a v1 that is not ours is never touched (FR-008, FR-009)", () => {
  const complete = stateNamed("complete");
  const rows: Array<[string, (root: string, outside: string) => void]> = [
    ["a hub with other text", (root) => (complete(root), write(root, HUB, "# Version v1\n\nmine\n"))],
    ["a registry with one row added", (root) => (stateNamed("one registry")(root), write(root, ISSUES, `${issuesText}| Q-001 | mine | Open | none |\n`))],
    ["a registry with one byte changed", (root) => (stateNamed("both registries")(root), write(root, BLOCKERS, blockersText.replace("Evidence", "evidence")))],
    ["a hub without the registries", (root) => (directory(root, `${V1}/stories`), write(root, HUB, hubText(DAY)))],
    ["the second registry without the first", (root) => (directory(root, `${V1}/stories`), write(root, BLOCKERS, blockersText))],
    ["a registry without stories/", (root) => write(root, ISSUES, issuesText)],
    ["an extra visible file", (root) => (complete(root), write(root, `${V1}/notes.md`, "mine\n"))],
    ["a case variant of a registry name", (root) => (directory(root, `${V1}/stories`), write(root, `${V1}/issues.md`, issuesText))],
    ["a stories/ that is not empty", (root) => (complete(root), write(root, `${V1}/stories/001-a/001-a.md`, "mine\n"))],
    ["a hidden file in stories/ that is not empty", (root) => (complete(root), write(root, KEEP, "mine\n"))],
    ["a stories that is a file", (root) => write(root, `${V1}/stories`, "mine\n")],
    ["an impossible day", (root) => (complete(root), write(root, HUB, hubText("2026-13-40")))],
    ["a regular file at v1", (root) => write(root, V1, "mine\n")],
    [
      "a symbolic link at v1",
      (root, outside) => {
        directory(root, "knowledge/ongoing");
        symlinkSync(outside, path.join(root, ...V1.split("/")));
      },
    ],
  ];
  for (const [name, build] of rows) {
    it(name, async () => {
      const [root, control, outside] = [tempDir(), tempDir(), tempDir("rdd-core-init-outside-")];
      write(outside, "keep.txt", "keep");
      build(root, outside);
      build(control, outside);
      const before = snapshot(root).filter((line) => line.startsWith(`${path.join(...V1.split("/"))}`));
      const outsideBefore = snapshot(outside);

      const result = await init(root);
      expect(result.status).toBe("initialized");
      expect(result).not.toHaveProperty("initialVersion");
      expect(snapshot(root).filter((line) => line.startsWith(`${path.join(...V1.split("/"))}`))).toEqual(before);
      expect(snapshot(outside)).toEqual(outsideBefore);
      // And it is the ordinary run: the same result and the same tree as without the option.
      expect(withoutRoot(result)).toEqual(withoutRoot(await init(control, null)));
      expect(contents(root)).toEqual(contents(control));
    });
  }

  it.skipIf(isRoot)("an unreadable v1", async () => {
    const root = tempDir();
    directory(root, V1);
    const folder = path.join(root, ...V1.split("/"));
    chmodSync(folder, 0o000);
    try {
      const result = await init(root);
      expect(result.status).toBe("initialized");
      expect(result).not.toHaveProperty("initialVersion");
    } finally {
      chmodSync(folder, 0o700);
    }
    expect(readdirSync(folder)).toEqual([]);
  });
});

describe("a half-written v1 in a project that is no longer empty (A-1, FR-009, AC-006, AC-009)", () => {
  for (const state of ["stories only", "one registry", "both registries"]) {
    for (const dryRun of [false, true]) {
      it(`${state}: ${dryRun ? "the preview shows the conflict" : "the run is refused"} and nothing changes`, async () => {
        const root = tempDir();
        stateNamed(state)(root);
        write(root, "README.md", "# Mine\n");
        const before = snapshot(root);
        const result = await init(root, DAY, { dryRun });
        expect(result.status).toBe(dryRun ? "previewed" : "refused");
        if (result.status !== "previewed" && result.status !== "refused") return;
        expect(result.plan.filter((e) => e.action === "conflict")).toEqual([{ path: V1, type: "directory", action: "conflict", conflict: { reason: "incomplete-initial-version" } }]);
        expect(result).not.toHaveProperty("initialVersion");
        expect(snapshot(root)).toEqual(before);
      });
    }
  }

  it("initializes as an ordinary non-empty project once the folder is removed", async () => {
    const root = tempDir();
    stateNamed("one registry")(root);
    write(root, "README.md", "# Mine\n");
    expect((await init(root)).status).toBe("refused");
    rmSync(path.join(root, ...V1.split("/")), { recursive: true });
    const result = await init(root);
    expect(result.status).toBe("initialized");
    expect(result).not.toHaveProperty("initialVersion");
    expect(exists(root, V1)).toBe(false);
  });

  it("a run refused for another conflict creates no v1 entry (FR-011)", async () => {
    const root = tempDir();
    write(root, "AGENTS.md", "mine\n");
    const before = snapshot(root);
    expect((await init(root)).status).toBe("refused");
    expect(snapshot(root)).toEqual(before);
  });
});

describe("SC-003: interrupted at every seed step, resumed on a later day (FR-008, FR-011, NFR-1)", async () => {
  const operations = await cleanRunOperations((fileSystem, root) => runInitialization(request(root), fileSystem));
  const first = operations.findIndex(([operation, argument]) => operation === "makeDirectory" && argument === V1);
  const commit = operations.findIndex(([operation, argument]) => operation === "publish" && argument === PROJECT_MANIFEST_PATH);

  it("has seed steps before the commit point", () => {
    expect(first).toBeGreaterThanOrEqual(0);
    expect(commit).toBeGreaterThan(first);
    expect(operations.slice(first, commit).filter(([operation, argument]) => operation === "publish" && argument.startsWith(V1)).map(([, argument]) => argument)).toEqual([ISSUES, BLOCKERS, KEEP, HUB]);
  });

  for (let index = first; index <= commit; index++) {
    const [operation, argument] = operations[index] ?? ["", ""];
    it(`a failure at step ${index + 1} (${operation}${argument.startsWith(".rdd/init-") ? "" : ` ${argument}`}) leaves no manifest, and a later rerun finishes without rewriting anything`, async () => {
      const root = tempDir();
      const failing = instrument(createProjectFileSystem(root), {
        before: (_operation, _argument, count) => {
          if (count === index + 1) throw errno("EIO");
        },
      });
      expect((await runInitialization(request(root), failing)).status).toBe("failed");
      expect(exists(root, PROJECT_MANIFEST_PATH)).toBe(false);
      const hubExisted = exists(root, HUB);
      const files = snapshot(root).filter((line) => line.split("|")[1] === "f" && !line.startsWith(".rdd"));

      expect(await init(root, LATER)).toMatchObject({ status: "initialized", initialVersion: "v1" });
      expectCompleteVersion(root, hubExisted ? DAY : LATER);
      for (const line of files) expect(snapshot(root)).toContain(line);
    });
  }
});

describe("SC-006: overlapping runs and a v1 that appears mid-run (PD-4, NFR-1)", () => {
  const foreign = "# Version v1\n\nregistered by someone else\n";

  it("a v1 created by someone else after planning is not written into", async () => {
    const root = tempDir();
    const fileSystem = instrument(createProjectFileSystem(root), {
      before: (operation, argument) => {
        if (operation === "makeDirectory" && argument === V1) write(root, HUB, foreign);
      },
    });
    const result = await runInitialization(request(root), fileSystem);
    expect(result).toMatchObject({ status: "failed", failure: { path: V1, reason: "an entry appeared at this path after planning (EEXIST)" } });
    expect(readdirSync(path.join(root, ...V1.split("/")))).toEqual(["v1.md"]);
    expect(read(root, HUB)).toBe(foreign);
    expect(exists(root, PROJECT_MANIFEST_PATH)).toBe(false);
  });

  /** A port that lets someone else write `relative` after the version was examined and before the plan is classified. */
  const plantingBeforeClassification = (root: string, relative: string): ProjectFileSystem => {
    const inner = createProjectFileSystem(root);
    let planted = false;
    return {
      ...inner,
      inspect: (p) => {
        if (!planted) {
          // The first inspection of an empty root is the classification's: the examination found nothing to inspect.
          planted = true;
          write(root, relative, foreign);
        }
        return inner.inspect(p);
      },
    };
  };

  it("a v1 created by someone else between its examination and the classification is not written into", async () => {
    const root = tempDir();
    const result = await runInitialization(request(root), plantingBeforeClassification(root, `${V1}/notes.md`));
    expect(result).toMatchObject({ status: "failed", failure: { path: V1, reason: "an entry appeared at this path after planning (EEXIST)" } });
    expect(readdirSync(path.join(root, ...V1.split("/")))).toEqual(["notes.md"]);
    expect(read(root, `${V1}/notes.md`)).toBe(foreign);
    expect(exists(root, PROJECT_MANIFEST_PATH)).toBe(false);
  });

  it("a hub created by someone else between the examination and the classification refuses the run before anything is written", async () => {
    const root = tempDir();
    const result = await runInitialization(request(root), plantingBeforeClassification(root, HUB));
    expect(result.status).toBe("refused");
    expect(names(root)).toEqual(["knowledge/", "knowledge/ongoing/", `${V1}/`, HUB]);
    expect(read(root, HUB)).toBe(foreign);
  });

  it("a run with another selection that sees the first run's files is refused, writes nothing, and the first run completes", async () => {
    const root = tempDir();
    const integration: InitializationIntegration = { id: "test-agent", directories: [], files: [{ path: "CLAUDE.md", kind: "template", content: new TextEncoder().encode("pointer\n") }] };
    let second: InitializationResult | undefined;
    let unchangedBySecond = false;
    const fileSystem = instrument(createProjectFileSystem(root), {
      after: async (operation, argument) => {
        if (operation !== "publish" || argument !== "CLAUDE.md") return;
        expect(readdirSync(path.join(root, ...V1.split("/")))).toEqual(["stories"]);
        const before = snapshot(root);
        second = await init(root);
        unchangedBySecond = JSON.stringify(snapshot(root)) === JSON.stringify(before);
      },
    });
    const result = await runInitialization(request(root, DAY, { integrations: [integration] }), fileSystem);
    expect(second?.status).toBe("refused");
    expect(unchangedBySecond).toBe(true);
    expect(result).toMatchObject({ status: "initialized", initialVersion: "v1" });
    expectCompleteVersion(root, DAY);
    expect(read(root, PROJECT_MANIFEST_PATH)).toContain("test-agent");
  });

  it("a seed file created by someone else immediately before ours is linked stays theirs, and no manifest is published", async () => {
    const root = tempDir();
    const fileSystem = instrument(createProjectFileSystem(root), {
      before: (operation, argument) => {
        if (operation === "publish" && argument === ISSUES) writeFileSync(path.join(root, ...ISSUES.split("/")), "theirs\n");
      },
    });
    const result = await runInitialization(request(root), fileSystem);
    expect(result).toMatchObject({ status: "failed", failure: { path: ISSUES, reason: "an entry appeared at this path after planning (EEXIST)" } });
    expect(read(root, ISSUES)).toBe("theirs\n");
    expect(exists(root, HUB)).toBe(false);
    expect(exists(root, PROJECT_MANIFEST_PATH)).toBe(false);
  });
});

describe("access bounds (NFR-2, NFR-3)", () => {
  it("lists only the root of an empty directory", async () => {
    const root = tempDir();
    const { fileSystem, calls } = recording(createProjectFileSystem(root));
    await runInitialization(request(root, DAY, { dryRun: true }), fileSystem);
    expect(calls.listNames).toEqual([""]);
    expect(calls.readPrefix).toEqual([]);
  });

  it("lists only the named areas and the version's own folders, reads only its four files, and enters nothing else", async () => {
    const root = tempDir();
    directory(root, "knowledge/fundamental");
    stateNamed("complete")(root);
    write(root, ".git/HEAD", "ref");
    const { fileSystem, calls } = recording(createProjectFileSystem(root));
    await runInitialization(request(root, DAY, { dryRun: true }), fileSystem);
    expect([...new Set(calls.listNames)].sort()).toEqual(["", "knowledge", "knowledge/fundamental", "knowledge/ongoing", V1, `${V1}/stories`]);
    expect(calls.readPrefix.filter((p) => p.startsWith("knowledge/")).filter((p) => ![ISSUES, BLOCKERS, KEEP, HUB].includes(p))).toEqual([]);
    expect([...calls.inspect, ...calls.readPrefix, ...calls.listNames].filter((p) => p.startsWith(".git"))).toEqual([]);
  });

  it("never enters a populated source folder", async () => {
    const root = tempDir();
    write(root, "src/deep/app.ts", "export {};\n");
    const { fileSystem, calls } = recording(createProjectFileSystem(root));
    await runInitialization(request(root, DAY, { dryRun: true }), fileSystem);
    expect([...calls.inspect, ...calls.readPrefix, ...calls.listNames].filter((p) => p.startsWith("src"))).toEqual([]);
  });
});
