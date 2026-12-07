import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { runAdoption } from "../src/initialization/adoption.js";
import { createProjectFileSystem } from "../src/initialization/project-file-system.js";
import type { ProjectFileSystem } from "../src/initialization/project-file-system.js";
import { bundledAllResources, bundledInstalledResources, skillSource, tempDir, write } from "./initialization-helpers.js";
import { PROJECT_MANIFEST_PATH } from "./initialization-manifest.js";

const TOOLKIT = "0.0.0";
const resources = await bundledInstalledResources();
const all = await bundledAllResources();
const first = resources[0];
const skills = all.filter((r) => r.kind === "skill");
const firstSkill = skills[0];
if (first === undefined || firstSkill === undefined) throw new Error("the bundled copy lacks a resource or a skill");

interface Access {
  inspect: string[];
  listNames: string[];
  readPrefix: Array<[string, number]>;
  mutating: string[];
}

function tracing(inner: ProjectFileSystem): { fileSystem: ProjectFileSystem; access: Access } {
  const access: Access = { inspect: [], listNames: [], readPrefix: [], mutating: [] };
  const fileSystem: ProjectFileSystem = {
    ...inner,
    inspect: (p) => (access.inspect.push(p), inner.inspect(p)),
    listNames: (p) => (access.listNames.push(p), inner.listNames(p)),
    readPrefix: (p, n) => (access.readPrefix.push([p, n]), inner.readPrefix(p, n)),
    makeDirectory: (p) => (access.mutating.push(`makeDirectory ${p}`), inner.makeDirectory(p)),
    writeTemporary: (b) => (access.mutating.push("writeTemporary"), inner.writeTemporary(b)),
    publish: (r, t) => (access.mutating.push(`publish ${t}`), inner.publish(r, t)),
    removeTemporary: (r) => (access.mutating.push(`removeTemporary ${r.path}`), inner.removeTemporary(r)),
  };
  return { fileSystem, access };
}

async function report(root: string, withSource = false): Promise<Access> {
  const { fileSystem, access } = tracing(createProjectFileSystem(root));
  const result = await runAdoption({ root, toolkitVersion: TOOLKIT, ...(withSource ? { integrationSources: [skillSource()] } : {}) }, fileSystem);
  expect(result.status).toBe("inspected");
  return access;
}

function installAll(root: string): void {
  for (const r of resources) write(root, r.path, r.bytes);
}

describe("adoption access (AC-002, AC-012, NFR-2)", () => {
  it("lists only the root, knowledge and .rdd, each at most once and only when it exists", async () => {
    expect((await report(tempDir())).listNames).toEqual([""]);
    const full = tempDir();
    installAll(full);
    mkdirSync(path.join(full, "knowledge", "fundamental"), { recursive: true });
    mkdirSync(path.join(full, "knowledge", "ongoing"));
    mkdirSync(path.join(full, ".rdd"));
    write(full, "knowledge/fundamental/user.md", "keep");
    write(full, "knowledge/deep/very/deep.md", "keep");
    expect([...(await report(full)).listNames].sort()).toEqual(["", ".rdd", "knowledge"]);
  });

  it("with an integration also lists only the integration directories that exist, each once", async () => {
    const root = tempDir();
    installAll(root);
    const top = firstSkill.path.split("/")[0] ?? "";
    const skillsDirectory = path.posix.dirname(path.posix.dirname(firstSkill.path));
    const skillFolder = path.posix.dirname(firstSkill.path);
    write(root, firstSkill.path, firstSkill.bytes);
    const listed = (await report(root, true)).listNames;
    expect([...listed].sort()).toEqual(["", skillFolder, skillsDirectory, top].filter((v, i, a) => a.indexOf(v) === i).sort());
    expect(new Set(listed).size).toBe(listed.length);
  });

  it("inspects and reads only planned paths", async () => {
    const root = tempDir();
    installAll(root);
    write(root, "notes/todo.md", "keep");
    write(root, "notes/deeper/x.md", "keep");
    write(root, ".git/HEAD", "ref");
    write(root, ".gitignore", "x");
    write(root, "CLAUDE.md", "user");
    mkdirSync(path.join(root, ".rdd"));
    const planned = new Set([
      ".rdd",
      "knowledge",
      "knowledge/fundamental",
      "knowledge/ongoing",
      PROJECT_MANIFEST_PATH,
      ...resources.map((r) => r.path),
      ...skills.flatMap((s) => {
        const parts = s.path.split("/");
        return parts.map((_, i) => parts.slice(0, i + 1).join("/"));
      }),
    ]);
    const access = await report(root, true);
    for (const p of [...access.inspect, ...access.readPrefix.map(([p]) => p)]) expect(planned.has(p), p).toBe(true);
    for (const forbidden of [".git", ".gitignore", "notes", "CLAUDE.md"]) {
      expect(access.inspect.filter((p) => p === forbidden || p.startsWith(`${forbidden}/`))).toEqual([]);
    }
  });

  it("never inspects, lists or reads anything inside knowledge/fundamental or knowledge/ongoing", async () => {
    const root = tempDir();
    installAll(root);
    for (const dir of ["knowledge/fundamental", "knowledge/ongoing"]) {
      write(root, `${dir}/doc.md`, "keep");
      write(root, `${dir}/sub/b.md`, "keep");
    }
    const access = await report(root);
    for (const p of [...access.inspect, ...access.listNames, ...access.readPrefix.map(([p]) => p)]) {
      expect(p, p).not.toMatch(/^knowledge\/(fundamental|ongoing)\//);
    }
    expect(access.listNames).not.toContain("knowledge/fundamental");
    expect(access.listNames).not.toContain("knowledge/ongoing");
  });

  it("never reads a file whose size differs from the bundled size, and reads an equal-size file with exactly the bundled size", async () => {
    const root = tempDir();
    installAll(root);
    const other = resources[1];
    if (other === undefined) throw new Error("the bundled copy has fewer than two installed resources");
    write(root, first.path, "different size");
    const access = await report(root);
    expect(access.readPrefix.map(([p]) => p)).not.toContain(first.path);
    for (const [p, n] of access.readPrefix) expect(n, p).toBe(resources.find((r) => r.path === p)?.bytes.length);
    expect(access.readPrefix.map(([p]) => p).sort()).toEqual(resources.filter((r) => r.path !== first.path).map((r) => r.path).sort());
  });

  it("makes no mutating call in report mode", async () => {
    const root = tempDir();
    installAll(root);
    expect((await report(root, true)).mutating).toEqual([]);
  });

  it("does the same number of inspections, listings and reads for 5,000-entry directories as for a small project", async () => {
    const small = tempDir();
    installAll(small);
    write(small, firstSkill.path, firstSkill.bytes);
    mkdirSync(path.join(small, "knowledge", "ongoing"), { recursive: true });
    write(small, "knowledge/ongoing/v0/released.md", "snapshot");

    const large = tempDir();
    installAll(large);
    write(large, firstSkill.path, firstSkill.bytes);
    mkdirSync(path.join(large, "knowledge", "ongoing", "v0"), { recursive: true });
    write(large, "knowledge/ongoing/v0/released.md", "snapshot");
    const skillsDirectory = path.join(large, path.posix.dirname(path.posix.dirname(firstSkill.path)));
    mkdirSync(path.join(large, "knowledge", "ongoing", "many"), { recursive: true });
    for (let i = 0; i < 5000; i++) {
      writeFileSync(path.join(large, "knowledge", "ongoing", "many", `f${i}.md`), "x");
      writeFileSync(path.join(skillsDirectory, `user-skill-${i}.md`), "x");
    }

    const a = await report(small, true);
    const b = await report(large, true);
    expect(b.inspect.length).toBe(a.inspect.length);
    expect(b.listNames.length).toBe(a.listNames.length);
    expect(b.readPrefix.length).toBe(a.readPrefix.length);
    expect(b.listNames.sort()).toEqual(a.listNames.sort());
  });

  it("repeats the extra listing only when the filesystem contradicts one (Q-002)", async () => {
    const root = tempDir();
    installAll(root);
    const real = createProjectFileSystem(root);
    let calls = 0;
    // The first listing of the root misses an entry that exists: the directory is listed once more.
    const stale: ProjectFileSystem = {
      ...real,
      listNames: async (p) => {
        const names = await real.listNames(p);
        if (p === "" && calls++ === 0) return names.filter((n) => n !== first.path);
        return names;
      },
    };
    const { fileSystem, access } = tracing(stale);
    const result = await runAdoption({ root, toolkitVersion: TOOLKIT }, fileSystem);
    expect(result.status).toBe("inspected");
    expect(access.listNames.filter((p) => p === "")).toHaveLength(2);
    expect(result.status === "inspected" ? result.inspection.resources.find((e) => e.path === first.path)?.state : undefined).toBe("identical");
  });
});
