import type { ProjectManifest, ProjectResource } from "@rdd-toolkit/schemas";
import type { ResourceKind } from "@rdd-toolkit/methodology";
import { sha256Hex } from "@rdd-toolkit/methodology";
import type { Examinable, KnownFile } from "./examinable.js";
import type { ManifestDiscrepancy, NotVerifiedNotice, ValidationFinding } from "./types.js";

/** One file the walk of FR-005 and FR-007 examines. A recorded subject carries its record; an expected, unrecorded one does not. */
export interface Subject {
  readonly path: string;
  readonly kind: ResourceKind;
  readonly record?: { readonly size: number; readonly sha256: string };
  readonly integration?: string;
}

export interface RecordClassification {
  readonly subjects: Subject[];
  readonly findings: ValidationFinding[];
  readonly notices: NotVerifiedNotice[];
}

function discrepancy(path: string, record: ProjectResource, kind: ManifestDiscrepancy, integration?: string): ValidationFinding {
  return {
    severity: "error",
    code: "manifest-discrepancy",
    path,
    type: "file",
    kind: record.kind,
    ...(integration === undefined ? {} : { integration }),
    reason: { kind: "discrepancy", discrepancy: kind },
  };
}

function matches(record: ProjectResource, known: KnownFile): boolean {
  return record.kind === known.kind && record.size === known.size && record.sha256 === sha256Hex(known.bytes);
}

/**
 * Plan steps 6 and 8 (FR-005, FR-006; PD-5 (e), PD-8): sorts every recorded resource into the
 * files to examine (only paths in the examinable set), manifest discrepancies (equal versions)
 * and the "not examined" notices. Nothing here touches the filesystem.
 */
export function classifyRecords(manifest: ProjectManifest, examinable: Examinable, equalVersions: boolean, bundledVersion: string): RecordClassification {
  const subjects: Subject[] = [];
  const findings: ValidationFinding[] = [];
  const notices: NotVerifiedNotice[] = [];

  const examineOrNote = (record: ProjectResource, integration?: string): void => {
    if (examinable.paths.has(record.path)) {
      subjects.push({ path: record.path, kind: record.kind, record: { size: record.size, sha256: record.sha256 }, ...(integration === undefined ? {} : { integration }) });
    } else {
      notices.push({ code: "resource-not-examined", check: "recorded-resources", path: record.path, ...(integration === undefined ? {} : { integration }) });
    }
  };

  for (const record of manifest.resources) {
    if (equalVersions) {
      const known = examinable.bundled.get(record.path);
      if (known === undefined) findings.push(discrepancy(record.path, record, "not-in-methodology"));
      else if (!matches(record, known)) findings.push(discrepancy(record.path, record, "differs-from-methodology"));
      // A record outside the examinable set is a discrepancy and is never examined.
      if (examinable.paths.has(record.path)) examineOrNote(record);
    } else {
      examineOrNote(record);
    }
  }

  for (const integration of manifest.integrations) {
    const contribution = examinable.contributions.get(integration.id);
    if (contribution === undefined) {
      // No registered adapter: its contribution cannot be compared, whatever the versions (C-13).
      notices.push({ code: "integration-not-registered", check: "bundle-comparison", integration: integration.id });
    }
    for (const record of integration.resources) {
      if (equalVersions && contribution !== undefined) {
        const known = contribution.get(record.path);
        if (known === undefined) findings.push(discrepancy(record.path, record, "not-in-integration", integration.id));
        else if (!matches(record, known)) findings.push(discrepancy(record.path, record, "differs-from-integration", integration.id));
        if (examinable.paths.has(record.path)) examineOrNote(record, integration.id);
      } else {
        examineOrNote(record, integration.id);
      }
    }
  }

  if (!equalVersions) {
    // One notice per skipped check, scoped to the core and the registered integrations (C-13).
    for (const check of ["bundle-comparison", "expected-resources"] as const) {
      notices.push({ code: "version-not-bundled", check, projectVersion: manifest.methodologyVersion, bundledVersion });
    }
  }
  return { subjects, findings, notices };
}

/**
 * FR-007: with equal versions, the resources the methodology expects that the manifest does not
 * record: every bundled `governing` and `template` resource, and every file contributed by a
 * recorded integration that has a registered adapter. The manifest is partial after adoption, so
 * an unlisted resource is unmanaged, never assumed absent.
 */
export function expectedUnrecorded(manifest: ProjectManifest, examinable: Examinable): Subject[] {
  const recorded = new Set<string>([...manifest.resources.map((r) => r.path), ...manifest.integrations.flatMap((i) => i.resources.map((r) => r.path))]);
  const subjects: Subject[] = [];
  for (const [path, known] of examinable.bundled) {
    if ((known.kind === "governing" || known.kind === "template") && !recorded.has(path)) subjects.push({ path, kind: known.kind });
  }
  const seen = new Set(subjects.map((s) => s.path));
  for (const integration of manifest.integrations) {
    const contribution = examinable.contributions.get(integration.id);
    if (contribution === undefined) continue;
    for (const [path, known] of contribution) {
      if (!recorded.has(path) && !seen.has(path)) {
        seen.add(path);
        subjects.push({ path, kind: known.kind, integration: integration.id });
      }
    }
  }
  return subjects;
}
