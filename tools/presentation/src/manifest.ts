// Manifest version 1 (presentation-releases/MANIFEST.md; Story v3/004, FR-023). The checks restate Landing's consumer
// at e0f52e4 (apps/landing/toolkit/consumer.ts): gate 2 (format), coherence rules 2, 4 and 5 (gate 4), gate 6
// (compatibility of the contracts a release provides) and gate 7 (eligibility). They collect every problem instead of
// stopping at the first. Story v3/005 (Slice 9, FR-052, D-3) activates the presentation artifact, its contracts
// `appearance`, `snapshot` and `components`, and `studioBuiltFrom` within version 1; the Toolkit's own rules stay
// stricter than a consumer's (extra fields refused; `studioBuiltFrom` required with a presentation artifact).

export type ReleaseKind = "local" | "internal" | "public-presentation";
export type ArtifactKind = "documentation" | "presentation";

export interface ProducedBy {
  release: string;
  commit: string;
}

export interface ManifestArtifact {
  kind: ArtifactKind;
  package: string;
  version: string;
  file: string;
  integrity: string;
  producedBy: ProducedBy;
  contracts?: Record<string, number>;
}

export interface Manifest {
  manifestVersion: number;
  release: string;
  kind: ReleaseKind;
  publicPresentationApproval: { by: string; date: string; record: string } | null;
  productRelease: string;
  source: { commit: string; tag: string | null; clean: boolean };
  methodologyVersion: string;
  contracts: Record<string, number>;
  artifacts: ManifestArtifact[];
  /** What RDD Studio's page is built from: the release's presentation artifact, by package and integrity (FR-051). Only with that artifact. */
  studioBuiltFrom?: { package: string; integrity: string };
}

/** The contracts a presentation artifact provides, each at the one major a consumer supports (gate 6). */
export const PRESENTATION_CONTRACTS = ["appearance", "snapshot", "components"] as const;

/** `rdd-artifact.json`. */
export interface ArtifactIdentity {
  package: string;
  version: string;
  producedBy: ProducedBy;
  contracts: Record<string, number>;
}

export const PRODUCT_OWNER = "Toolkit Product Owner";
const releaseKinds: readonly string[] = ["local", "internal", "public-presentation"];
const artifactKinds: readonly string[] = ["documentation", "presentation"];
const sha512 = /^sha512-[A-Za-z0-9+/]{86}==$/;
const commit = /^[0-9a-f]{40}$/;
const plainFile = /^[A-Za-z0-9._-]+\.tgz$/;
const packageName = /^@rdd-toolkit\/[a-z0-9][a-z0-9._-]*$/;
const version = /^\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?$/;
const date = /^\d{4}-\d{2}-\d{2}$/;
const show = (value: unknown): string => (value === undefined ? "nothing" : JSON.stringify(value));
const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === "object" && value !== null && !Array.isArray(value);

function contractProblems(value: unknown, where: string): string[] {
  if (!isRecord(value)) return [`${where}: expected an object of contract majors; found ${show(value)}`];
  return Object.entries(value)
    .filter(([, major]) => !Number.isInteger(major) || (major as number) < 1)
    .map(([name, major]) => `${where}.${name}: expected a positive integer major; found ${show(major)}`);
}

/** Gate 2: the manifest's format. Returns every problem. */
export function formatProblems(value: unknown): string[] {
  const problems: string[] = [];
  const fail = (field: string, expected: string, found: unknown): void => {
    problems.push(`gate 2, manifest ${field}: expected ${expected}; found ${show(found)}`);
  };
  if (!isRecord(value)) return [`gate 2, manifest: expected a JSON object; found ${show(value)}`];
  const m = value;
  if (m["manifestVersion"] !== 1) fail("manifestVersion", "1, the supported major", m["manifestVersion"]);
  if (typeof m["release"] !== "string" || !m["release"]) fail("release", "a release identity", m["release"]);
  if (!releaseKinds.includes(m["kind"] as string)) fail("kind", releaseKinds.join(" | "), m["kind"]);
  const approval = m["publicPresentationApproval"];
  if (approval !== null && (!isRecord(approval) || typeof approval["by"] !== "string" || typeof approval["record"] !== "string" || typeof approval["date"] !== "string" || !date.test(approval["date"]))) {
    fail("publicPresentationApproval", "null, or { by, date (YYYY-MM-DD), record }", approval);
  }
  if (m["kind"] === "public-presentation" && approval === null) fail("publicPresentationApproval", "the Toolkit Product Owner's approval for a public-presentation release", approval);
  if (m["kind"] === "public-presentation" && isRecord(approval) && approval["by"] !== PRODUCT_OWNER) fail("publicPresentationApproval.by", PRODUCT_OWNER, approval["by"]);
  if (m["kind"] !== "public-presentation" && approval !== null) fail("publicPresentationApproval", `null for a ${String(m["kind"])} release`, approval);
  if (typeof m["productRelease"] !== "string" || !m["productRelease"]) fail("productRelease", "the product release described", m["productRelease"]);
  const source = m["source"];
  if (!isRecord(source) || typeof source["commit"] !== "string" || !commit.test(source["commit"]) || !(source["tag"] === null || typeof source["tag"] === "string") || typeof source["clean"] !== "boolean") {
    fail("source", "{ commit (40 hex), tag (string or null), clean (boolean) }", source);
  }
  if (typeof m["methodologyVersion"] !== "string" || !version.test(m["methodologyVersion"])) fail("methodologyVersion", "a version such as 2.2.0", m["methodologyVersion"]);
  problems.push(...contractProblems(m["contracts"], "gate 2, manifest contracts"));
  if (!Array.isArray(m["artifacts"]) || m["artifacts"].length === 0) {
    fail("artifacts", "a non-empty list", m["artifacts"]);
    return problems;
  }
  const seen = new Set<string>();
  m["artifacts"].forEach((artifact: unknown, index: number) => {
    const at = `artifacts[${index}]`;
    if (!isRecord(artifact)) return fail(at, "an object", artifact);
    if (!artifactKinds.includes(artifact["kind"] as string)) fail(`${at}.kind`, artifactKinds.join(" | "), artifact["kind"]);
    if (typeof artifact["package"] !== "string" || !packageName.test(artifact["package"])) fail(`${at}.package`, "an @rdd-toolkit/ package name", artifact["package"]);
    if (typeof artifact["version"] !== "string" || !version.test(artifact["version"])) fail(`${at}.version`, "an exact version", artifact["version"]);
    if (typeof artifact["file"] !== "string" || !plainFile.test(artifact["file"])) fail(`${at}.file`, "a plain .tgz file name, with no directory", artifact["file"]);
    if (typeof artifact["integrity"] !== "string" || !sha512.test(artifact["integrity"])) fail(`${at}.integrity`, "an npm sha512 integrity", artifact["integrity"]);
    const producedBy = artifact["producedBy"];
    if (!isRecord(producedBy) || typeof producedBy["release"] !== "string" || typeof producedBy["commit"] !== "string" || !commit.test(producedBy["commit"])) {
      fail(`${at}.producedBy`, "{ release, commit (40 hex) }", producedBy);
    }
    if (artifact["contracts"] !== undefined) problems.push(...contractProblems(artifact["contracts"], `gate 2, manifest ${at}.contracts`));
    for (const key of [`kind:${String(artifact["kind"])}`, `package:${String(artifact["package"])}`, `file:${String(artifact["file"])}`]) {
      if (seen.has(key)) fail(at, "each kind, package and file named once", key);
      seen.add(key);
    }
  });
  // Story v3/005 (FR-051, FR-052): `studioBuiltFrom` names the presentation artifact, with its keys in this order, because a consumer compares it as text.
  const built = m["studioBuiltFrom"];
  const presentation = (m["artifacts"] as unknown[]).some((artifact) => isRecord(artifact) && artifact["kind"] === "presentation");
  if (built !== undefined) {
    if (!isRecord(built) || JSON.stringify(Object.keys(built)) !== JSON.stringify(["package", "integrity"]) || typeof built["package"] !== "string" || !packageName.test(built["package"]) || typeof built["integrity"] !== "string" || !sha512.test(built["integrity"])) {
      fail("studioBuiltFrom", "{ package, integrity }, in that order", built);
    }
    if (!presentation) fail("studioBuiltFrom", "absent for a release without a presentation artifact (FR-051)", built);
  } else if (presentation) fail("studioBuiltFrom", "what RDD Studio's page is built from, for a release with a presentation artifact (FR-051)", built);
  const allowed = new Set(["manifestVersion", "release", "kind", "publicPresentationApproval", "productRelease", "source", "methodologyVersion", "contracts", "artifacts", "studioBuiltFrom"]);
  for (const key of Object.keys(m)) if (!allowed.has(key)) fail(key, "no field beyond manifest version 1 (FR-023)", m[key]);
  return problems;
}

const sameContracts = (a: Record<string, number>, b: Record<string, number>): boolean => [...new Set([...Object.keys(a), ...Object.keys(b)])].every((key) => a[key] === b[key]);

/** Gate 4, coherence rules 2 and 4: each artifact's identity equals its entry; the contracts are exactly the union. */
export function coherenceProblems(manifest: Manifest, identities: ReadonlyMap<string, ArtifactIdentity>): string[] {
  const problems: string[] = [];
  const union = new Map<string, number>();
  for (const artifact of manifest.artifacts) {
    const identity = identities.get(artifact.file);
    const where = `gate 4, ${artifact.file} package/rdd-artifact.json`;
    if (!identity) {
      problems.push(`${where}: expected the artifact's identity file; found none`);
      continue;
    }
    const expected = JSON.stringify({ package: artifact.package, version: artifact.version, producedBy: artifact.producedBy });
    const found = JSON.stringify({ package: identity.package, version: identity.version, producedBy: identity.producedBy });
    if (expected !== found) problems.push(`${where}: expected ${expected}; found ${found}`);
    if (artifact.contracts !== undefined && !sameContracts(artifact.contracts, identity.contracts)) problems.push(`${where}: expected contracts ${JSON.stringify(artifact.contracts)}; found ${JSON.stringify(identity.contracts)}`);
    for (const [name, major] of Object.entries(identity.contracts)) {
      const other = union.get(name);
      if (other !== undefined && other !== major) problems.push(`${where}: expected contract ${name} major ${other}, as another artifact declares; found ${major}`);
      union.set(name, major);
    }
  }
  const { manifest: own, ...declared } = manifest.contracts;
  if (own !== undefined && own !== manifest.manifestVersion) problems.push(`gate 4, manifest contracts.manifest: expected manifestVersion ${manifest.manifestVersion}; found ${own}`);
  if (own === undefined) problems.push("gate 4, manifest contracts.manifest: expected 1 (the union plus manifest, FR-023); found nothing");
  if (!sameContracts(Object.fromEntries(union), declared)) problems.push(`gate 4, manifest contracts: expected the union of the artifacts' contracts ${JSON.stringify(Object.fromEntries([...union].sort()))}; found ${JSON.stringify(declared)}`);
  // Rule 5: Studio was built from the presentation artifact this release names.
  if (manifest.studioBuiltFrom !== undefined) {
    const presentation = manifest.artifacts.find((artifact) => artifact.kind === "presentation");
    const expected = presentation ? { package: presentation.package, integrity: presentation.integrity } : null;
    if (JSON.stringify(manifest.studioBuiltFrom) !== JSON.stringify(expected)) problems.push(`gate 4, manifest studioBuiltFrom: expected ${JSON.stringify(expected)}; found ${JSON.stringify(manifest.studioBuiltFrom)}`);
  }
  return problems;
}

/** Gate 6 for the contracts each kind of artifact provides, and gate 7's source rule. */
export function eligibilityProblems(manifest: Manifest): string[] {
  const problems: string[] = [];
  if (manifest.artifacts.some((artifact) => artifact.kind === "documentation") && manifest.contracts["documentationFormat"] !== 1) {
    problems.push(`gate 6, manifest contracts.documentationFormat: expected a supported major (1); found ${show(manifest.contracts["documentationFormat"])}`);
  }
  if (manifest.artifacts.some((artifact) => artifact.kind === "presentation")) {
    for (const contract of PRESENTATION_CONTRACTS) if (manifest.contracts[contract] !== 1) problems.push(`gate 6, manifest contracts.${contract}: expected a supported major (1); found ${show(manifest.contracts[contract])}`);
  }
  if (manifest.kind !== "local" && (manifest.source.tag === null || !manifest.source.clean)) {
    problems.push(`gate 7, manifest source: expected a tagged, clean source for a ${manifest.kind} release; found ${JSON.stringify(manifest.source)}`);
  }
  if (manifest.kind !== "local" && manifest.source.tag !== manifest.release) problems.push(`manifest source.tag: expected the release identity ${manifest.release}; found ${show(manifest.source.tag)}`);
  return problems;
}

/** Every manifest-v1 problem of a manifest, given its artifacts' identities. */
export function manifestProblems(value: unknown, identities: ReadonlyMap<string, ArtifactIdentity>): string[] {
  const format = formatProblems(value);
  if (format.length > 0) return format;
  const manifest = value as Manifest;
  return [...coherenceProblems(manifest, identities), ...eligibilityProblems(manifest)];
}
