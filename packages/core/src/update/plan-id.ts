import { resourceSetIdentity, sha256Hex } from "@rdd-toolkit/methodology";
import type { InstallableResource } from "../initialization/types.js";
import type { BuiltPlan } from "./plan.js";
import type { AdmittedTargets } from "./types.js";

// The plan identifier (spec FR-008, plan PD-6): SHA-256 of a fixed prefix and a canonical
// serialization of everything the plan does or relies on. Nothing in it depends on the project's
// directory, the time, listing order or coordination state.

/** A deterministic JSON text: object keys sorted, `undefined` omitted, arrays in their given order. */
export function canonicalJson(value: unknown): string {
  if (value === null || typeof value !== "object") return JSON.stringify(value) ?? "null";
  if (Array.isArray(value)) return `[${value.map((item) => canonicalJson(item)).join(",")}]`;
  const entries = Object.entries(value as Record<string, unknown>)
    .filter(([, item]) => item !== undefined)
    .sort((a, b) => (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0));
  return `{${entries.map(([key, item]) => `${JSON.stringify(key)}:${canonicalJson(item)}`).join(",")}}`;
}

export interface IdentifierInput {
  /** The exact bytes of the manifest examined. */
  readonly manifestBytes: Uint8Array;
  readonly bundledVersion: string;
  /** Every bundled resource (all kinds), as the verified read returned it. */
  readonly bundled: readonly InstallableResource[];
  readonly targets: AdmittedTargets;
  readonly plan: BuiltPlan & { readonly resulting: NonNullable<BuiltPlan["resulting"]> };
}

export function planIdentifier(input: IdentifierInput): string {
  const files = (list: AdmittedTargets["core"]): unknown[] =>
    list.map((file) => ({ path: file.path, kind: file.kind, size: file.bytes.length, sha256: sha256Hex(file.bytes), origin: file.origin }));
  const document = {
    source: sha256Hex(input.manifestBytes),
    target: {
      version: input.bundledVersion,
      resourceSet: resourceSetIdentity(input.bundled.map((resource) => ({ path: resource.path, kind: resource.kind, sha256: sha256Hex(resource.bytes) }))),
      core: files(input.targets.core),
      integrations: input.targets.integrations.map((integration) => ({ id: integration.id, files: files(integration.files) })),
    },
    entries: input.plan.facts.map((fact) => ({
      path: fact.entry.path,
      origin: fact.entry.origin,
      integration: fact.entry.integration ?? null,
      recorded: fact.recorded,
      target: fact.target,
      action: fact.entry.action,
      reason: fact.entry.reason,
      replacement: fact.entry.replacement ?? null,
    })),
    directories: input.plan.directories.map((directory) => ({ path: directory.path, parent: directory.parent, neededFor: directory.neededFor })),
    manifest: sha256Hex(input.plan.resulting.text),
  };
  return sha256Hex(`rdd-update-plan-v1\n${canonicalJson(document)}`);
}
