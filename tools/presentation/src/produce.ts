// `produce` and `produce-local` (Story v3/004, plan §1.7). One exclusive staging directory is the lock and the work
// area; every check runs before anything is placed; one rename places the release; the ledger rename is the commit
// point. Git is only read.
import { createHash } from "node:crypto";
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, renameSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { checkChangelog } from "@rdd-toolkit/distribution-tools/changelog";
import ts from "typescript";
import { checkApproval } from "./approval.js";
import { BuildRefusal, npmVersion } from "./build.js";
import { buildArtifact, tarballFiles } from "./builder.js";
import { documentationBuilder } from "./builders/documentation.js";
import { presentationBuilder } from "./builders/presentation.js";
import { checkReleases, identityOf, incompleteEntries, manifestOf } from "./check.js";
import { compatibilityProblems } from "./compatibility.js";
import { commitOf, dirtyPaths, gitText, showFile } from "./git.js";
import { describe, landingCompare, localIdentity, releaseVersion, TOOLKIT_MANIFEST, toolkitVersionAt } from "./identity.js";
import { readLedger, type ProducedLine, serialize } from "./ledger.js";
import { type ArtifactIdentity, type Manifest, type ManifestArtifact, manifestProblems, PRODUCT_OWNER } from "./manifest.js";
import { CHANGELOG, DOCUMENTATION_PACKAGE, layoutOf, PRESENTATION_PACKAGE, RELEASES, WORKSPACE } from "./paths.js";
import { decidePresentationVersion, latestPresentation, presentationStateOf } from "./presentation-version.js";
import { verifyProvenance } from "./provenance.js";
import { packageProblems } from "./safety.js";
import { changedBetween, declarationsAt, driftAt } from "./sources.js";
import { readTarball } from "./tar.js";
import { checkVersion, digestsOf } from "./version.js";

export { tarballFiles };

export class Refusal extends Error {
  constructor(readonly problems: string[]) {
    super(`refused:\n  ${problems.join("\n  ")}`);
  }
}

export interface ProduceOptions {
  root: string;
  release: string;
  kind: "internal" | "public-presentation";
  describes: string;
  label: string;
  /** The internal-release approval entry, `path#anchor`. */
  approval: string;
  documentation: { mode: "new"; version: string } | { mode: "carry"; release: string };
  /**
   * The presentation artifact (Story v3/005, Slice 9): built fresh, its version decided by the version rule, or carried from a release. Either way
   * the release passes the provenance step and records `studioBuiltFrom`.
   */
  presentation?: { mode: "new" } | { mode: "carry"; release: string };
  /** The compatibility record `path#anchor`, required when this release is the first to hold the presentation artifact (D-3, plan §6.4). */
  compatibility?: string;
  /** Releases whose other (non-documentation) artifacts are carried forward byte for byte; a presentation artifact among them passes provenance. */
  carryArtifacts?: string[];
  baseline?: boolean;
  freezeStart?: string;
  publicDecision?: string;
  currency?: string;
  prePublication?: string;
  now?: () => Date;
  /** Test seams: stop after a step, or change the staged package before the binding check. Never set by the CLI. */
  seams?: { after?: (step: number) => void; staged?: (packageDirectory: string) => void; introduce?: { kind: "presentation"; tarball: string }[] };
}

export interface Produced {
  release: string;
  line: ProducedLine;
  directory: string;
  /** True when the release already existed: it was checked and returned as it is, and nothing was built or written. */
  reused: boolean;
  /** The changelog's section for the release's version, for the Product Owner to read; absent for a reused release. */
  section?: string;
}

const sha256 = (bytes: Buffer): string => createHash("sha256").update(bytes).digest("hex");

/** A reference `path#anchor` that resolves at a revision to a file holding a heading with that anchor. */
function referenceProblem(root: string, revision: string, reference: string | undefined, what: string): string | null {
  if (!reference) return `${what} is required`;
  const hash = reference.indexOf("#");
  const file = hash > 0 ? reference.slice(0, hash) : reference;
  const text = showFile(root, revision, file);
  if (!text) return `${what} ${reference}: ${file} does not exist at ${revision}`;
  if (hash > 0) {
    const anchor = reference.slice(hash + 1);
    const anchors = text
      .toString("utf8")
      .split("\n")
      .filter((line) => /^#{1,6} /.test(line))
      .map((line) => line.replace(/^#+ /, "").toLowerCase().replace(/[^\p{L}\p{N}\s_-]/gu, "").trim().replace(/\s/g, "-"));
    if (!anchors.includes(anchor)) return `${what} ${reference}: no heading with that anchor at ${revision}`;
  }
  return null;
}

/** Whether a commit is in the history of the local branch `main`. */
const isOnMain = (root: string, commit: string): boolean => gitText(root, ["for-each-ref", "--format=%(refname)", `--contains=${commit}`, "refs/heads/main"]).trim() !== "";

/** Removes the staging directory, which is also the lock. */
const unlock = (staging: string): void => rmSync(staging, { recursive: true, force: true });

export async function produce(options: ProduceOptions): Promise<Produced> {
  const layout = layoutOf(options.root);
  const root = options.root;
  const now = options.now ?? (() => new Date());
  const today = now().toISOString().slice(0, 10);
  const release = options.release;

  // 1. Lock.
  try {
    mkdirSync(layout.staging);
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "EEXIST") throw new Refusal([`${path.basename(layout.staging)} exists: another production is running or was interrupted; run recover`]);
    throw error;
  }
  writeFileSync(path.join(layout.staging, "owner.json"), `${JSON.stringify({ pid: process.pid, host: os.hostname(), command: "produce", release, started: now().toISOString() })}\n`);
  options.seams?.after?.(1);

  try {
    // 2. Pre-checks, reading only; every problem is reported together.
    const problems: string[] = [];
    const ledger = readLedger(layout.ledger);
    problems.push(...checkReleases(layout.releases, { repository: root }).map((problem) => `releases root: ${problem}`));
    const head = commitOf(root, "HEAD");
    const source = head ?? "HEAD";
    const version = releaseVersion(release);
    const toolkit = toolkitVersionAt(root, source);
    if (version === null) problems.push(`${release} is not an identity v<MAJOR.MINOR.PATCH>, the Toolkit version (numbered identities are historical)`);
    else {
      if (toolkit === null) problems.push(`the Toolkit version in ${TOOLKIT_MANIFEST} at ${source} is unreadable`);
      else if (toolkit !== version) problems.push(`${release} is not the Toolkit version: ${TOOLKIT_MANIFEST} at ${source} declares ${toolkit}`);
    }
    // A release of the current Toolkit version that already exists is reused as it is: checked above, never rebuilt or overwritten. The tag and
    // the working tree do not matter here, because nothing is produced from them.
    const existing = ledger.lines.find((line): line is ProducedLine => line.status === "produced" && line.release === release);
    if (existing) {
      if (existing.kind !== options.kind) problems.push(`${release} already exists as ${existing.kind}, and a produced release never changes: ${options.kind} needs a new Toolkit version`);
      if (problems.length > 0) throw new Refusal(problems);
      unlock(layout.staging);
      return { release, line: existing, directory: path.join(layout.releases, release), reused: true };
    }
    // The changelog of the source revision must have a finished section for the Toolkit version declared there (Story v3.1/006, FR-010,
    // FR-011). A reused release has returned above, so it is neither checked nor printed.
    let section: string | undefined;
    if (toolkit !== null) {
      const changelog = checkChangelog(showFile(root, source, CHANGELOG) ?? undefined, toolkit);
      if (changelog.ok) section = changelog.section;
      else problems.push(...changelog.problems);
    }
    const last = ledger.lines.at(-1);
    if (version !== null && last && landingCompare(last.release, release) >= 0) problems.push(`${release} is not later than ${last.release}, the last identity the ledger records${last.status === "abandoned" ? " (abandoned)" : ""}; an identity is never reused`);
    if (existsSync(path.join(layout.releases, release))) problems.push(`${RELEASES}/${release} already exists`);
    const dirty = dirtyPaths(root);
    if (dirty.length > 0) problems.push(`the working tree is not clean: ${dirty.slice(0, 10).join(", ")}${dirty.length > 10 ? ", …" : ""}`);
    const tagged = commitOf(root, `refs/tags/${release}`);
    // The Toolkit's release tag is optional. One that exists names this version's commit, so the release may come from no other.
    if (tagged && tagged !== head) problems.push(`the tag ${release} points at ${tagged}, not HEAD ${head}`);
    if (!head) problems.push("HEAD names no commit");
    else if (!isOnMain(root, head)) problems.push(`the source HEAD ${head} is not on main`);
    if (gitText(root, ["ls-tree", "--name-only", source, `${RELEASES}/${release}`]).trim()) problems.push(`the source revision already contains ${RELEASES}/${release}`);
    const described = await describe(root, options.describes, options.label);
    if (!described.ok) problems.push(described.problem);
    const tag = tagged ? release : source;
    const internal = checkApproval(root, tag, options.approval, "internal-release", release, today);
    if (!internal.ok) problems.push(...internal.problems);
    let publicApproval: { date: string; record: string } | null = null;
    const produced = ledger.lines.filter((line): line is ProducedLine => line.status === "produced");
    const baselines = new Set(produced.filter((line) => line.baseline).map((line) => line.release));
    if (options.baseline) {
      if (options.kind !== "internal") problems.push("the migration baseline is internal (FR-034)");
      if (ledger.lines.length !== 0) problems.push("the migration baseline is the first release");
      if (options.documentation.mode !== "new") problems.push("the migration baseline builds a new Documentation artifact");
      if (!options.freezeStart || !commitOf(root, options.freezeStart)) problems.push("--freeze-start must name the commit that records the import");
    }
    if (options.kind === "public-presentation") {
      const decision = options.publicDecision ? checkApproval(root, tag, options.publicDecision, "public-presentation", release, today) : { ok: false as const, problems: ["a public-presentation release requires --public-decision"] };
      if (!decision.ok) problems.push(...decision.problems);
      else publicApproval = { date: decision.entry.date!, record: decision.record };
      for (const [reference, what] of [[options.currency, "--currency"], [options.prePublication, "--pre-publication"]] as const) {
        const problem = referenceProblem(root, tag, reference, what);
        if (problem) problems.push(problem);
      }
      const declarations = declarationsAt(root, source);
      if (!declarations) problems.push("impact detection has no declarations at the source revision (public-documentation/sources.json)");
      else {
        const drift = driftAt(root, source, declarations);
        if (drift.length > 0) problems.push(`impact shows drift at the source revision: ${drift.join(", ")}`);
        if (described.ok) {
          const changed = changedBetween(root, described.revision, source, declarations);
          if (changed.length > 0) problems.push(`declared sources differ between the described revision and the source revision, which no currency assessment covers here: ${changed.join(", ")}`);
        }
      }
    }
    // Carried artifacts: byte for byte from their release, checked against the ledger.
    const carried: { artifact: ManifestArtifact; bytes: Buffer }[] = [];
    const carry = (from: string, select: (artifact: ManifestArtifact) => boolean): void => {
      const line = produced.find((candidate) => candidate.release === from);
      if (!line) {
        problems.push(`cannot carry from ${from}: no produced release with that identity`);
        return;
      }
      for (const artifact of line.artifacts.filter(select)) {
        const file = path.join(layout.releases, from, artifact.file);
        const bytes = existsSync(file) ? readFileSync(file) : null;
        if (!bytes || `sha512-${createHash("sha512").update(bytes).digest("base64")}` !== artifact.integrity) problems.push(`the carried ${artifact.file} from ${from} differs from its ledger integrity`);
        else carried.push({ artifact, bytes });
      }
    };
    if (options.documentation.mode === "carry") {
      const from = options.documentation.release;
      const before = carried.length;
      carry(from, (artifact) => artifact.kind === "documentation");
      // The archive carries the changelog, so it goes forward only while the changelog is the one of the source revision (FR-017).
      const current = showFile(root, source, CHANGELOG);
      for (const { bytes } of carried.slice(before)) {
        const held = tarballFiles(bytes).get(CHANGELOG);
        if (held && current?.equals(held)) continue;
        problems.push(`The Documentation archive of ${from} has ${held ? `another ${CHANGELOG}` : `no ${CHANGELOG}`}, so it cannot be carried forward. Build a new one with --documentation new:<version>.`);
      }
    }
    if (options.presentation?.mode === "carry") {
      const [before, reported] = [carried.length, problems.length];
      carry(options.presentation.release, (artifact) => artifact.kind === "presentation");
      if (carried.length === before && problems.length === reported) problems.push(`cannot carry a presentation artifact from ${options.presentation.release}: it holds none`);
    }
    for (const from of options.carryArtifacts ?? []) carry(from, (artifact) => artifact.kind !== "documentation");
    if (options.presentation?.mode === "new" && carried.some(({ artifact }) => artifact.kind === "presentation")) problems.push("--presentation new and a carried presentation artifact exclude each other");
    if (options.kind === "public-presentation") {
      for (const { artifact } of carried) if (baselines.has(artifact.producedBy.release)) problems.push(`${artifact.file} was produced by the migration baseline ${artifact.producedBy.release}, which is never eligible for public presentation`);
    }
    // An artifact that comes into the release from elsewhere is held to its kind's safety rules, its kind and package together (D8-1, as accepted),
    // before anything is built.
    for (const { artifact, bytes } of carried) problems.push(...packageProblems(artifact.file, readTarball(bytes), { name: artifact.package, version: artifact.version, kind: artifact.kind }));
    for (const introduced of options.seams?.introduce ?? []) {
      const bytes = readFileSync(introduced.tarball);
      const identity = identityOf(bytes);
      const file = path.basename(introduced.tarball);
      if (identity) problems.push(...packageProblems(file, readTarball(bytes), { name: identity.package, version: identity.version, kind: introduced.kind }));
      else problems.push(`${file}: no package/rdd-artifact.json`);
    }
    // The first release that holds the presentation artifact cites a passing compatibility record made with this tool (D-3, plan §6.4).
    const holdsPresentation = options.presentation !== undefined || carried.some(({ artifact }) => artifact.kind === "presentation") || (options.seams?.introduce ?? []).some((introduced) => introduced.kind === "presentation");
    const introducesPresentation = holdsPresentation && !produced.some((line) => line.artifacts.some((artifact) => artifact.kind === "presentation"));
    if (introducesPresentation) problems.push(...compatibilityProblems(root, tag, options.compatibility));
    if (problems.length > 0) throw new Refusal(problems);

    // 3. Fresh build and binding; then the manifest and every check rule on the staged release.
    const commit = head!;
    const artifacts: ManifestArtifact[] = [];
    const tarballs = new Map<string, Buffer>();
    if (options.documentation.mode === "new") {
      const version = options.documentation.version;
      symlinkSync(path.join(root, "node_modules"), path.join(layout.staging, "node_modules"));
      const built = buildArtifact(documentationBuilder, root, commit, path.join(layout.staging, "work"), version, { release, commit }, options.seams?.staged);
      const previousLine = [...produced].reverse().find((line) => line.artifacts.some((artifact) => artifact.kind === "documentation"));
      const previousArtifact = previousLine?.artifacts.find((artifact) => artifact.kind === "documentation");
      const previous = previousArtifact ? { version: previousArtifact.version, digests: digestsOf(tarballFiles(readFileSync(path.join(layout.releases, previousLine!.release, previousArtifact.file)))) } : null;
      const decision = checkVersion(version, 1, previous, digestsOf(built.files));
      if (!decision.ok) throw new Refusal([decision.problem]);
      const file = path.basename(built.tarball);
      artifacts.push({ kind: "documentation", package: DOCUMENTATION_PACKAGE, version, file, integrity: built.integrity, producedBy: { release, commit } });
      tarballs.set(file, readFileSync(built.tarball));
    }
    if (options.presentation?.mode === "new") {
      // A first build answers what changed since the latest presentation artifact; the artifact is then built at the version the rule gives.
      const probe = buildArtifact(presentationBuilder, root, commit, path.join(layout.staging, "presentation-probe"), "0.0.0", { release, commit });
      const latest = latestPresentation(layout.releases);
      const decision = decidePresentationVersion(latest, presentationStateOf(probe.files));
      if (decision.action === "carry") throw new Refusal([`the presentation package does not differ from ${PRESENTATION_PACKAGE}@${latest!.version} of ${latest!.release}: carry it with --presentation carry:${latest!.release}`]);
      const built = buildArtifact(presentationBuilder, root, commit, path.join(layout.staging, "presentation"), decision.version, { release, commit }, options.seams?.staged);
      const file = path.basename(built.tarball);
      artifacts.push({ kind: "presentation", package: PRESENTATION_PACKAGE, version: decision.version, file, integrity: built.integrity, producedBy: { release, commit } });
      tarballs.set(file, readFileSync(built.tarball));
    }
    for (const introduced of options.seams?.introduce ?? []) {
      const bytes = readFileSync(introduced.tarball);
      const identity = identityOf(bytes)!;
      artifacts.push({ kind: introduced.kind, package: identity.package, version: identity.version, file: path.basename(introduced.tarball), integrity: `sha512-${createHash("sha512").update(bytes).digest("base64")}`, producedBy: identity.producedBy });
      tarballs.set(path.basename(introduced.tarball), bytes);
    }
    for (const { artifact, bytes } of carried) {
      artifacts.push(artifact);
      tarballs.set(artifact.file, bytes);
    }
    artifacts.sort((a, b) => (a.kind === b.kind ? a.package.localeCompare(b.package) : a.kind === "documentation" ? -1 : 1));
    const identities = new Map<string, ArtifactIdentity>();
    const contracts: Record<string, number> = { manifest: 1 };
    for (const [file, bytes] of tarballs) {
      const identity = identityOf(bytes);
      if (identity) {
        identities.set(file, identity);
        for (const [name, major] of Object.entries(identity.contracts)) contracts[name] = major;
      }
    }
    // Each artifact's safety, and no version reused for other bytes, before anything is built from it.
    const unsafe: string[] = [];
    for (const artifact of artifacts) unsafe.push(...packageProblems(artifact.file, readTarball(tarballs.get(artifact.file)!), { name: artifact.package, version: artifact.version, kind: artifact.kind }));
    for (const artifact of artifacts) {
      for (const other of produced.flatMap((p) => p.artifacts)) {
        if (other.package === artifact.package && other.version === artifact.version && other.integrity !== artifact.integrity) unsafe.push(`${artifact.package}@${artifact.version} would be reused with different bytes`);
      }
    }
    if (unsafe.length > 0) throw new Refusal(unsafe);
    // The provenance step (FR-051, plan §6.2), after packing and before placement: Studio's page at the source revision is built from exactly this
    // presentation artifact, whether it was built now or carried. An ordered release holds only a complete artifact (FR-053).
    let provenance: Awaited<ReturnType<typeof verifyProvenance>> | null = null;
    const presentationArtifact = artifacts.find((artifact) => artifact.kind === "presentation");
    if (presentationArtifact) {
      const bytes = tarballs.get(presentationArtifact.file)!;
      const incomplete = incompleteEntries(bytes);
      if (incomplete.length > 0) throw new Refusal(incomplete.map((entry) => `${presentationArtifact.file}: ${entry} is not yet provided; an ordered release holds only a complete presentation artifact (FR-053)`));
      provenance = await verifyProvenance({ root, revision: commit, tarball: bytes, artifact: { package: presentationArtifact.package, integrity: presentationArtifact.integrity }, scratch: path.join(layout.staging, "provenance"), carried: presentationArtifact.producedBy.release !== release });
    }
    const declarations = declarationsAt(root, commit);
    const line: ProducedLine = {
      release,
      status: "produced",
      kind: options.kind,
      baseline: options.baseline === true,
      source: { commit, tag: tagged ? release : null },
      described: { revision: (described as { revision: string }).revision, label: options.label },
      productRelease: (described as { productRelease: string }).productRelease,
      methodologyVersion: (JSON.parse(readFileSync(path.join(root, WORKSPACE, "documentation.json"), "utf8")) as { methodologyVersion: string }).methodologyVersion,
      contracts: Object.fromEntries(Object.entries(contracts).sort(([a], [b]) => (a === "manifest" ? -1 : b === "manifest" ? 1 : a.localeCompare(b)))),
      artifacts,
      ...(provenance === null ? {} : { studioBuiltFrom: provenance.studioBuiltFrom, studioBuild: provenance.studioBuild }),
      build: { typescript: ts.version, node: process.versions.node, npm: npmVersion() },
      approvals: { internal: options.approval, publicPresentation: publicApproval?.record ?? null },
      currencyAssessment: options.kind === "public-presentation" ? options.currency ?? null : null,
      prePublicationVerification: options.kind === "public-presentation" ? options.prePublication ?? null : null,
      freezeStart: options.baseline ? commitOf(root, options.freezeStart!) : null,
      drift: declarations ? driftAt(root, commit, declarations) : [],
    };
    const manifest: Manifest = manifestOf(line, publicApproval?.date ?? null);
    if (publicApproval) manifest.publicPresentationApproval = { by: PRODUCT_OWNER, date: publicApproval.date, record: publicApproval.record };
    const stagedRelease = path.join(layout.staging, "release", release);
    mkdirSync(stagedRelease, { recursive: true });
    writeFileSync(path.join(stagedRelease, "manifest.json"), `${JSON.stringify(manifest, null, 2)}\n`);
    for (const [file, bytes] of tarballs) writeFileSync(path.join(stagedRelease, file), bytes);
    const staged = [...manifestProblems(manifest, identities)];
    if (staged.length > 0) throw new Refusal(staged);
    options.seams?.after?.(3);

    // 4. Pending entry: the complete ledger line and the staged files' digests.
    const files = Object.fromEntries([...tarballs.keys(), "manifest.json"].sort().map((file) => [file, sha256(readFileSync(path.join(stagedRelease, file)))]));
    writeFileSync(path.join(layout.staging, "pending.json"), `${JSON.stringify({ line: serialize(line), files }, null, 2)}\n`);
    options.seams?.after?.(4);

    // 5. Place, in one rename.
    renameSync(stagedRelease, path.join(layout.releases, release));
    options.seams?.after?.(5);

    // 6. Commit point: the ledger, in one rename.
    const next = path.join(layout.staging, "ledger.next");
    writeFileSync(next, Buffer.concat([ledger.bytes, Buffer.from(`${serialize(line)}\n`)]));
    renameSync(next, layout.ledger);
    options.seams?.after?.(6);

    // 7. Cleanup.
    unlock(layout.staging);
    return { release, line, directory: path.join(layout.releases, release), reused: false, ...(section === undefined ? {} : { section }) };
  } catch (error) {
    // A refusal consumes nothing: before placement the staging directory is simply removed.
    if (error instanceof Refusal || error instanceof BuildRefusal) {
      if (!existsSync(path.join(layout.releases, release)) || !existsSync(path.join(layout.staging, "pending.json"))) unlock(layout.staging);
      throw error instanceof Refusal ? error : new Refusal(error.problems);
    }
    throw error;
  }
}

export interface LocalOptions {
  root: string;
  out: string;
  now?: () => Date;
  /** Also builds the presentation artifact from the working state (Story v3/005, Slice 8). */
  presentation?: "new";
}

/** A local integration artifact from any working state, written only to `out`; never ordered or entered in the ledger. */
export async function produceLocal(options: LocalOptions): Promise<{ identity: string; directory: string; manifest: Manifest }> {
  const now = options.now ?? (() => new Date());
  const identity = localIdentity(now());
  const commit = commitOf(options.root, "HEAD")!;
  const clean = dirtyPaths(options.root).length === 0;
  const scratch = mkdtempSync(path.join(os.tmpdir(), "rdd-produce-local-"));
  try {
    symlinkSync(path.join(options.root, "node_modules"), path.join(scratch, "node_modules"));
    const version = `1.0.0-${identity}`;
    const producedBy = { release: identity, commit };
    const tarballs = new Map<string, string>();
    const artifacts: ManifestArtifact[] = [];
    const builders = [documentationBuilder, ...(options.presentation === "new" ? [presentationBuilder] : [])];
    try {
      for (const builder of builders) {
        const built = buildArtifact(builder, options.root, null, builder.kind === "documentation" ? scratch : path.join(scratch, builder.kind), version, producedBy);
        const file = path.basename(built.tarball);
        tarballs.set(file, built.tarball);
        artifacts.push({ kind: builder.kind, package: builder.package, version, file, integrity: built.integrity, producedBy });
      }
    } catch (error) {
      if (error instanceof BuildRefusal) throw new Refusal(error.problems);
      throw error;
    }
    const identities = new Map([...tarballs].map(([file, source]) => [file, identityOf(readFileSync(source))!]));
    const contracts: Record<string, number> = {};
    for (const read of identities.values()) Object.assign(contracts, read.contracts);
    const manifest: Manifest = {
      manifestVersion: 1,
      release: identity,
      kind: "local",
      publicPresentationApproval: null,
      productRelease: `local@${commit}`,
      source: { commit, tag: null, clean },
      methodologyVersion: (JSON.parse(readFileSync(path.join(options.root, WORKSPACE, "documentation.json"), "utf8")) as { methodologyVersion: string }).methodologyVersion,
      contracts: { manifest: 1, ...Object.fromEntries(Object.entries(contracts).sort(([a], [b]) => a.localeCompare(b))) },
      artifacts,
    };
    // A presentation artifact is written only after its safety rules, the provenance step against the working tree and the manifest's rules hold for
    // it; a refusal leaves nothing in `out`. A local artifact may still have entries that are not yet provided.
    if (options.presentation === "new") {
      const presentation = artifacts.find((artifact) => artifact.kind === "presentation")!;
      try {
        const evidence = await verifyProvenance({ root: options.root, revision: null, tarball: readFileSync(tarballs.get(presentation.file)!), artifact: { package: presentation.package, integrity: presentation.integrity }, scratch: path.join(scratch, "provenance") });
        manifest.studioBuiltFrom = evidence.studioBuiltFrom;
      } catch (error) {
        if (error instanceof BuildRefusal) throw new Refusal(error.problems);
        throw error;
      }
      const problems = [...manifestProblems(manifest, identities), ...artifacts.flatMap((artifact) => packageProblems(artifact.file, readTarball(readFileSync(tarballs.get(artifact.file)!)), { name: artifact.package, version: artifact.version, kind: artifact.kind }))];
      if (problems.length > 0) throw new Refusal(problems);
    }
    const directory = path.join(options.out, identity);
    mkdirSync(directory, { recursive: false });
    for (const [file, source] of tarballs) copyFileSync(source, path.join(directory, file));
    writeFileSync(path.join(directory, "manifest.json"), `${JSON.stringify(manifest, null, 2)}\n`);
    return { identity, directory, manifest };
  } finally {
    rmSync(scratch, { recursive: true, force: true });
  }
}
