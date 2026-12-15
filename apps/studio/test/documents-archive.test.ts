import { existsSync, readFileSync, rmSync } from "node:fs";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { createDocuments } from "../src/server/documents/index.js";
import type { Documents } from "../src/server/documents/index.js";
import { releasedDocument } from "../src/server/run.js";
import { initializedProject, madeRoots, versionHub, write } from "./records-helpers.js";

// Story v2/011, slice 6 (VC-11; FR-018 to FR-020, AC-017 to AC-019, AC-029, EC-1, EC-6, PD-6): the read-only archive over real Core and the real record reader, on temporary
// synthetic projects. The status is read from disk at each open and write; a status that cannot be read is not `Released`.

const opened: Documents[] = [];
afterEach(async () => {
  for (const documents of opened.splice(0)) await documents.dispose();
  for (const root of madeRoots().splice(0)) rmSync(root, { recursive: true, force: true });
});

const DOC = (version: string): string => `knowledge/ongoing/${version}/stories/001-x/01-spec.md`;

async function project(contract: string | null = "2.2.0"): Promise<string> {
  // `null`: a methodology with no record contract set. The bundled methodology has one since the 2.2.0 freeze, so an earlier version is declared.
  const root = await initializedProject(contract ?? "2.1.0");
  for (const [version, status] of [["v1", "Released"], ["v2", "In Development"], ["v3", "Releasd"]] as const) {
    write(root, `knowledge/ongoing/${version}/${version}.md`, versionHub(status));
    write(root, DOC(version), `# ${version}\n`);
  }
  write(root, "knowledge/ongoing/v1/notes.json", "{}\n");
  write(root, "knowledge/fundamental/a.md", "# a\n");
  return root;
}

function documentsFor(root: string, hold?: (point: "before-archive-check" | "after-archive-check", file: string) => Promise<void>): Documents {
  const documents = createDocuments({ root, onFault: () => undefined, released: (file) => releasedDocument(root, file), ...(hold === undefined ? {} : { hooks: { archive: hold } }) });
  opened.push(documents);
  return documents;
}

const bytes = (text: string): Buffer => Buffer.from(text);
const onDisk = (root: string, file: string): string => readFileSync(path.join(root, ...file.split("/")), "utf8");

async function versionOf(documents: Documents, file: string): Promise<string> {
  const outcome = await documents.service.open(file);
  if (!outcome.ok) throw new Error(`could not open ${file}: ${outcome.reason}`);
  return outcome.header.version;
}

describe("opening beneath a released version (FR-018, AC-017)", () => {
  it("is read-only with that reason for every file of the version, and nothing else changes", async () => {
    const documents = documentsFor(await project());
    for (const file of [DOC("v1"), "knowledge/ongoing/v1/v1.md", "knowledge/ongoing/v1/notes.json"]) {
      const outcome = await documents.service.open(file);
      expect(outcome.ok && [outcome.header.editable, outcome.header.readOnly], file).toEqual([false, "released-version"]);
    }
    for (const file of [DOC("v2"), DOC("v3"), "knowledge/fundamental/a.md"]) {
      const outcome = await documents.service.open(file);
      expect(outcome.ok && [outcome.header.editable, outcome.header.readOnly], file).toEqual([true, undefined]);
    }
  });

  it("has no archive in a project whose methodology has no record contract (EC-1)", async () => {
    const root = await project(null);
    const documents = documentsFor(root);
    const base = await versionOf(documents, DOC("v1"));
    expect(await documents.service.save(DOC("v1"), base, bytes("# v1\nmore\n"))).toMatchObject({ kind: "saved" });
  });
});

describe("writing beneath a released version (FR-019, AC-018)", () => {
  it("refuses a save and a recreation, writing nothing", async () => {
    const root = await project();
    const documents = documentsFor(root);
    const base = await versionOf(documents, DOC("v1"));
    expect(await documents.service.save(DOC("v1"), base, bytes("changed\n"))).toEqual({ kind: "cannot-save", reason: "released-version" });
    expect(onDisk(root, DOC("v1"))).toBe("# v1\n");
    const gone = "knowledge/ongoing/v1/stories/001-x/02-plan.md";
    expect(await documents.service.recreate(gone, bytes("back\n"))).toEqual({ kind: "cannot-save", reason: "released-version" });
    expect(existsSync(path.join(root, ...gone.split("/")))).toBe(false);
  });

  it("reads the status again at the save: a release recorded after the document was opened writes nothing", async () => {
    const root = await project();
    const documents = documentsFor(root);
    const base = await versionOf(documents, DOC("v2"));
    write(root, "knowledge/ongoing/v2/v2.md", versionHub("Released"));
    expect(await documents.service.save(DOC("v2"), base, bytes("late\n"))).toEqual({ kind: "cannot-save", reason: "released-version" });
    expect(onDisk(root, DOC("v2"))).toBe("# v2\n");
  });

  it("refuses a save held just before the check when the release lands, and writes one already past it (the stated instant)", async () => {
    for (const [point, outcome, after] of [["before-archive-check", { kind: "cannot-save", reason: "released-version" }, "# v2\n"], ["after-archive-check", { kind: "saved" }, "typed\n"]] as const) {
      const root = await project();
      let reached: string | undefined;
      const documents = documentsFor(root, async (at, file) => {
        if (at !== point) return;
        reached = file;
        write(root, "knowledge/ongoing/v2/v2.md", versionHub("Released"));
      });
      const base = await versionOf(documents, DOC("v2"));
      expect(await documents.service.save(DOC("v2"), base, bytes("typed\n")), point).toMatchObject(outcome);
      expect(reached, point).toBe(DOC("v2"));
      expect(onDisk(root, DOC("v2")), point).toBe(after);
    }
  });
});
