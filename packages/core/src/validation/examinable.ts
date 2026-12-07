import type { ResourceKind, StructureRuleSet } from "@rdd-toolkit/methodology";
import { RddFailure } from "../failure.js";
import type { InitializationIntegration, InstallableResource } from "../initialization/types.js";

/** What the Toolkit itself knows about a path of the methodology or of an integration. */
export interface KnownFile {
  readonly kind: ResourceKind;
  readonly size: number;
  /** The bytes, for comparison with a record. Never retained in a result. */
  readonly bytes: Uint8Array;
}

/**
 * The examinable resource paths (plan PD-8): every resource of the bundled methodology and every
 * file contributed by any registered integration. The set depends only on the Toolkit. The
 * project's manifest can supply expectations about these paths and never widens the set.
 */
export interface Examinable {
  /** The bundled methodology's resources by path (all kinds). */
  readonly bundled: ReadonlyMap<string, KnownFile>;
  /** Each registered integration's contribution by path. */
  readonly contributions: ReadonlyMap<string, ReadonlyMap<string, KnownFile>>;
  readonly paths: ReadonlySet<string>;
}

export function buildExaminable(resources: readonly InstallableResource[], integrations: readonly InitializationIntegration[]): Examinable {
  const bundled = new Map<string, KnownFile>();
  const paths = new Set<string>();
  for (const resource of resources) {
    bundled.set(resource.path, { kind: resource.kind, size: resource.bytes.length, bytes: resource.bytes });
    paths.add(resource.path);
  }
  const contributions = new Map<string, ReadonlyMap<string, KnownFile>>();
  for (const integration of integrations) {
    const files = new Map<string, KnownFile>();
    for (const file of integration.files) {
      files.set(file.path, { kind: file.kind, size: file.content.length, bytes: file.content });
      paths.add(file.path);
    }
    contributions.set(integration.id, files);
  }
  return { bundled, contributions, paths };
}

/**
 * Runtime consistency check of the Toolkit's own data: no examinable path may equal or lie
 * beneath a top-level entry that a rule set declares, so a rule set can never lead validation
 * to read a resource through the layout traversal, nor the reverse. A violation can only be a
 * defect in the Toolkit and is an operational failure; the check reads no project data.
 */
export function assertDisjointFromRules(paths: ReadonlySet<string>, catalog: readonly StructureRuleSet[]): void {
  for (const set of catalog) {
    for (const entry of set.entries) {
      for (const path of paths) {
        if (path === entry.name || path.startsWith(`${entry.name}/`)) {
          throw new RddFailure("operational", "the bundled structural rules cannot be used: a methodology resource lies inside the layout that a structural rule set describes");
        }
      }
    }
  }
}
