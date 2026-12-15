import { mkdtempSync, readFileSync, readdirSync, realpathSync, rmSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { describe, expect, it } from "vitest";
import {
  HISTORICAL_ROOT,
  IDENTITY_2_0_0,
  IDENTITY_2_1_0,
  WITHOUT_INTEGRATION,
  WITH_INTEGRATION,
  WITH_INTEGRATION_2_1_0,
  authenticate,
  identityOf,
  loadHistoricalProject,
  materializeHistoricalProject,
  sha256,
  storedName,
} from "./historical-fixture.js";

/**
 * The historical test projects (Story 009, slice 1; plan section 4.8, decision C-03): byte-exact
 * captures of what the unchanged Toolkit build installed with methodology 2.0.0. These tests
 * authenticate them; later slices consume them as the one source of "an earlier project".
 */

const PREVIOUS_POINTER = "@AGENTS.md\n";

function clone(name: string, change: (files: { path: string; bytes: Buffer }[]) => { path: string; bytes: Buffer }[]) {
  const project = loadHistoricalProject(name);
  return { ...project, files: change(project.files.map((file) => ({ ...file }))) };
}

describe("the historical 2.0.0 project with the claude-code integration is genuine", () => {
  const project = loadHistoricalProject(WITH_INTEGRATION);

  it("authenticates: manifest identity, every recorded file, the ledger identity and the previous pointer", () => {
    expect(authenticate(project, { integrations: ["claude-code"], pointer: PREVIOUS_POINTER })).toEqual([]);
  });

  it("records methodology 2.0.0, toolkit 0.0.0, 16 methodology resources and 13 integration resources", () => {
    const manifest = JSON.parse(project.files.find((file) => file.path === ".rdd/manifest.json")?.bytes.toString("utf8") ?? "{}");
    expect(manifest.methodologyVersion).toBe("2.0.0");
    expect(manifest.toolkitVersion).toBe("0.0.0");
    expect(manifest.resources).toHaveLength(4);
    expect(manifest.integrations).toHaveLength(1);
    expect(manifest.integrations[0].id).toBe("claude-code");
    expect(manifest.integrations[0].resources).toHaveLength(13);
    expect(identityOf([...manifest.resources, ...manifest.integrations[0].resources.filter((r: { kind: string }) => r.kind === "skill")])).toBe(IDENTITY_2_0_0);
  });

  it("holds the pointer as exactly 11 bytes", () => {
    const pointer = project.files.find((file) => file.path === "CLAUDE.md");
    expect(pointer?.bytes.length).toBe(11);
    expect(pointer?.bytes.toString("latin1")).toBe(PREVIOUS_POINTER);
  });

  it("lists every directory a fresh initialization creates, empty ones included", () => {
    expect(project.directories).toEqual(expect.arrayContaining([".claude", ".claude/skills", ".rdd", "knowledge", "knowledge/fundamental", "knowledge/ongoing"]));
  });
});

describe("the historical 2.0.0 project without an integration is genuine", () => {
  const project = loadHistoricalProject(WITHOUT_INTEGRATION);
  const withIntegration = loadHistoricalProject(WITH_INTEGRATION);

  it("authenticates, and has no pointer file and no skill", () => {
    expect(authenticate(project, { integrations: [] })).toEqual([]);
    expect(project.files.map((file) => file.path)).toEqual([".rdd/manifest.json", "AGENTS.md", "DEVELOPMENT_METHODOLOGY.md", "PRODUCT_METHODOLOGY.md", "TEST_METHODOLOGY.md"]);
  });

  it("carries the same four methodology files as the project with the integration", () => {
    for (const file of project.files.filter((f) => f.path !== ".rdd/manifest.json")) {
      expect(sha256(file.bytes), file.path).toBe(sha256(withIntegration.files.find((f) => f.path === file.path)?.bytes ?? Buffer.alloc(0)));
    }
  });
});

const CANONICAL_POINTER = "@AGENTS.md\n@DEVELOPMENT_METHODOLOGY.md\n@PRODUCT_METHODOLOGY.md\n@TEST_METHODOLOGY.md\n";

describe("the historical 2.1.0 project with the claude-code integration is genuine (Story v2/006, slice 5)", () => {
  const project = loadHistoricalProject(WITH_INTEGRATION_2_1_0);
  const expectation = { methodologyVersion: "2.1.0", integrations: ["claude-code"], pointer: CANONICAL_POINTER } as const;

  it("authenticates: manifest identity, every recorded file, the ledger identity and the canonical pointer", () => {
    expect(authenticate(project, expectation)).toEqual([]);
  });

  it("records methodology 2.1.0, toolkit 0.0.0, 4 methodology resources and 14 integration resources of which 13 are Skills", () => {
    const manifest = JSON.parse(project.files.find((file) => file.path === ".rdd/manifest.json")?.bytes.toString("utf8") ?? "{}");
    expect(manifest.methodologyVersion).toBe("2.1.0");
    expect(manifest.toolkitVersion).toBe("0.0.0");
    expect(manifest.resources).toHaveLength(4);
    expect(manifest.integrations[0].resources).toHaveLength(14);
    const skills = manifest.integrations[0].resources.filter((r: { kind: string }) => r.kind === "skill");
    expect(skills).toHaveLength(13);
    expect(identityOf([...manifest.resources, ...skills])).toBe(IDENTITY_2_1_0);
  });

  it("holds the canonical four-import pointer, 84 bytes", () => {
    const pointer = project.files.find((file) => file.path === "CLAUDE.md");
    expect(pointer?.bytes.length).toBe(84);
    expect(pointer?.bytes.toString("latin1")).toBe(CANONICAL_POINTER);
  });

  it("is refused as a 2.0.0 project, and a changed byte is refused as a 2.1.0 project", () => {
    expect(authenticate(project, { integrations: ["claude-code"], pointer: CANONICAL_POINTER }).join("\n")).toMatch(/methodology version 2\.1\.0/);
    const changed = clone(WITH_INTEGRATION_2_1_0, (files) => files.map((file) => (file.path === ".claude/skills/rdd-migrate/SKILL.md" ? { ...file, bytes: Buffer.concat([file.bytes, Buffer.from("x")]) } : file)));
    expect(authenticate(changed, expectation).join("\n")).toMatch(/rdd-migrate\/SKILL\.md has size/);
  });
});

describe("authentication refuses what is not the genuine capture", () => {
  const expectation = { integrations: ["claude-code"], pointer: PREVIOUS_POINTER } as const;

  it("a changed byte in a recorded file", () => {
    const changed = clone(WITH_INTEGRATION, (files) => files.map((file) => (file.path === "TEST_METHODOLOGY.md" ? { ...file, bytes: Buffer.concat([file.bytes, Buffer.from("x")]) } : file)));
    expect(authenticate(changed, expectation).join("\n")).toMatch(/TEST_METHODOLOGY\.md has size/);
  });

  it("a changed byte of the same length", () => {
    const changed = clone(WITH_INTEGRATION, (files) =>
      files.map((file) => {
        if (file.path !== "TEST_METHODOLOGY.md") return file;
        const bytes = Buffer.from(file.bytes);
        bytes[0] = bytes[0] === 0x41 ? 0x42 : 0x41;
        return { ...file, bytes };
      }),
    );
    expect(authenticate(changed, expectation).join("\n")).toMatch(/TEST_METHODOLOGY\.md differs from its recorded SHA-256/);
  });

  it("a missing recorded file and an unrecorded extra file", () => {
    const missing = clone(WITH_INTEGRATION, (files) => files.filter((file) => file.path !== "AGENTS.md"));
    expect(authenticate(missing, expectation).join("\n")).toMatch(/AGENTS\.md is recorded but absent/);
    const extra = clone(WITH_INTEGRATION, (files) => [...files, { path: "NOTES.md", bytes: Buffer.from("x") }]);
    expect(authenticate(extra, expectation).join("\n")).toMatch(/NOTES\.md is not recorded/);
  });

  it("a pointer that is not the previous one, and a wrong set of integrations", () => {
    const pointer = clone(WITH_INTEGRATION, (files) => files.map((file) => (file.path === "CLAUDE.md" ? { ...file, bytes: Buffer.from("@AGENTS.md\n@OTHER.md\n") } : file)));
    expect(authenticate(pointer, expectation).join("\n")).toMatch(/pointer file is not the expected previous pointer/);
    expect(authenticate(loadHistoricalProject(WITH_INTEGRATION), { integrations: [] }).join("\n")).toMatch(/integrations/);
  });
});

describe("the stored form is inert and reversible", () => {
  it("never stores a name an agent would load by itself", () => {
    const stored: string[] = [];
    const walk = (directory: string, prefix: string): void => {
      for (const entry of readdirSync(directory, { withFileTypes: true })) {
        const relative = prefix === "" ? entry.name : `${prefix}/${entry.name}`;
        if (entry.isDirectory()) walk(path.join(directory, entry.name), relative);
        else stored.push(relative);
      }
    };
    walk(HISTORICAL_ROOT, "");
    expect(stored.length).toBeGreaterThan(20);
    for (const name of stored) {
      const segments = name.split("/");
      const file = (segments[segments.length - 1] ?? "").toLowerCase();
      if (file === "fixture.json" || file === "readme.md") continue;
      expect(file.endsWith(".resource"), name).toBe(true);
      expect(segments.slice(1, -1).some((segment) => segment.startsWith(".")), name).toBe(false);
      expect(["skill.md", "agents.md", "claude.md"].includes(file), name).toBe(false);
    }
  });

  it("maps a project path to its stored name", () => {
    expect(storedName(".claude/skills/rdd-fix/SKILL.md")).toBe("_claude/skills/rdd-fix/SKILL.md.resource");
    expect(storedName(".rdd/manifest.json")).toBe("_rdd/manifest.json.resource");
    expect(storedName("CLAUDE.md")).toBe("CLAUDE.md.resource");
  });

  it("materializes into a directory byte for byte, with the empty directories", () => {
    const target = realpathSync(mkdtempSync(path.join(os.tmpdir(), "rdd-historical-")));
    try {
      const project = loadHistoricalProject(WITH_INTEGRATION);
      materializeHistoricalProject(project, target);
      for (const file of project.files) expect(readFileSync(path.join(target, ...file.path.split("/"))).equals(file.bytes), file.path).toBe(true);
      expect(readdirSync(path.join(target, "knowledge", "ongoing"))).toEqual([]);
      expect(readdirSync(target).sort()).toEqual([".claude", ".rdd", "AGENTS.md", "CLAUDE.md", "DEVELOPMENT_METHODOLOGY.md", "PRODUCT_METHODOLOGY.md", "TEST_METHODOLOGY.md", "knowledge"]);
    } finally {
      rmSync(target, { recursive: true, force: true });
    }
  });
});
