import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { expect } from "vitest";
import { adoptProject, initializeProject, validateProject } from "../src/index.js";
import type { IntegrationSource, ValidationFinding, ValidationRequest, ValidationResult } from "../src/index.js";
import { createProjectFileSystem } from "../src/initialization/project-file-system.js";
import type { ProjectFileSystem } from "../src/initialization/project-file-system.js";
import { runValidation } from "../src/validation/engine.js";
import { bundledInstalledResources, skillSource, tempDir, write } from "./initialization-helpers.js";

export const TOOLKIT = "0.0.0";
export const AGENT = "test-agent";
export const MANIFEST = ".rdd/manifest.json";

/** A project made by `initializeProject`, with or without the Core-local integration. */
export async function makeProject(options: { agent?: boolean } = {}): Promise<string> {
  const root = tempDir();
  const result = await initializeProject({ root, toolkitVersion: TOOLKIT, ...(options.agent === true ? { integrationSources: [skillSource(AGENT)] } : {}) });
  expect(result.status).toBe("initialized");
  return root;
}

/** A project made by `adoptProject --confirm` from the installed resources that `keep` selects (default: all), with the three Knowledge directories. */
export async function adoptedProject(keep: (resource: { path: string; kind: string }) => boolean = () => true, agent = false): Promise<string> {
  const root = tempDir();
  for (const resource of await bundledInstalledResources()) if (keep(resource)) write(root, resource.path, resource.bytes);
  for (const directory of ["knowledge", "knowledge/fundamental", "knowledge/ongoing"]) write(root, `${directory}/.keep`, "");
  const result = await adoptProject({ root, toolkitVersion: TOOLKIT, confirm: true, ...(agent ? { integrationSources: [skillSource(AGENT)] } : {}) });
  expect(result.status).toBe("adopted");
  return root;
}

export const sources = (): IntegrationSource[] => [skillSource(AGENT)];

export async function validated(root: string, extra: Partial<ValidationRequest> = {}): Promise<Extract<ValidationResult, { status: "validated" }>> {
  const result = await validateProject({ root, integrationSources: sources(), ...extra });
  if (result.status !== "validated") throw new Error(`unexpected status ${result.status}`);
  return result;
}

export const keys = (findings: readonly ValidationFinding[]): string[] => findings.map((f) => `${f.code}:${f.path}`);
export const noticeKeys = (result: Extract<ValidationResult, { status: "validated" }>): string[] =>
  result.notVerified.map((n) => [n.code, n.check, n.path, n.integration].filter((part) => part !== undefined).join(":"));

export function readManifest(root: string): Record<string, unknown> {
  return JSON.parse(readFileSync(path.join(root, MANIFEST), "utf8")) as Record<string, unknown>;
}

export function editManifest(root: string, edit: (manifest: Record<string, unknown>) => void): void {
  const manifest = readManifest(root);
  edit(manifest);
  writeFileSync(path.join(root, MANIFEST), `${JSON.stringify(manifest, null, 2)}\n`);
}

export interface Trace {
  inspect: string[];
  listNames: string[];
  readPrefix: Array<[string, number]>;
  digest: Array<[string, number]>;
  /** Every operation in order, `<operation> <path>`. */
  all: string[];
}

/** A port that records every read operation, and throws if anything mutating is ever attempted. */
export function traced(inner: ProjectFileSystem): { fileSystem: ProjectFileSystem; trace: Trace } {
  const trace: Trace = { inspect: [], listNames: [], readPrefix: [], digest: [], all: [] };
  const refuse = (name: string) => (): never => {
    throw new Error(`validation attempted a mutating operation: ${name}`);
  };
  const fileSystem: ProjectFileSystem = {
    ...inner,
    inspect: (p) => (trace.inspect.push(p), trace.all.push(`inspect ${p}`), inner.inspect(p)),
    listNames: (p) => (trace.listNames.push(p), trace.all.push(`listNames ${p}`), inner.listNames(p)),
    readPrefix: (p, n) => (trace.readPrefix.push([p, n]), trace.all.push(`readPrefix ${p}`), inner.readPrefix(p, n)),
    digest: (p, n) => (trace.digest.push([p, n]), trace.all.push(`digest ${p}`), inner.digest(p, n)),
    makeDirectory: refuse("makeDirectory"),
    writeTemporary: refuse("writeTemporary"),
    publish: refuse("publish"),
    removeTemporary: refuse("removeTemporary"),
    verifyTemporary: refuse("verifyTemporary"),
  };
  return { fileSystem, trace };
}

/** Runs validation over a traced, read-only port. */
export async function validateTraced(root: string, extra: Partial<ValidationRequest> = {}): Promise<{ result: ValidationResult; trace: Trace }> {
  const { fileSystem, trace } = traced(createProjectFileSystem(root));
  const result = await runValidation({ root, integrationSources: sources(), ...extra }, fileSystem);
  return { result, trace };
}

/** A port that behaves like a case-sensitive volume: an entry is found only under its exact name. */
export function caseSensitive(inner: ProjectFileSystem): ProjectFileSystem {
  const parentOf = (p: string): string => (p.includes("/") ? p.slice(0, p.lastIndexOf("/")) : "");
  const exact = async (p: string): Promise<boolean> => {
    if (p === "") return true;
    const name = p.slice(p.lastIndexOf("/") + 1);
    return (await inner.listNames(parentOf(p))).includes(name);
  };
  return {
    ...inner,
    inspect: async (p) => ((await exact(p)) ? inner.inspect(p) : undefined),
  };
}
