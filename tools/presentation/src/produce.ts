// `produce` and `produce-local` (Story v3/004, plan §1.7). One exclusive staging directory is the lock and the work
// area; every check runs before anything is placed; one rename places the release; the ledger rename is the commit
// point. Git is only read.
import { createHash } from "node:crypto";
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, renameSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import ts from "typescript";
import { checkApproval } from "./approval.js";
import { BuildRefusal, bindingProblems, dataFiles, freshBuild, listFiles, npmVersion, pack, runFreshChecks, writePackage } from "./build.js";
import { checkReleases, identityOf, manifestOf } from "./check.js";
import { commitOf, dirtyPaths, gitText, showFile } from "./git.js";
import { describe, localIdentity, releaseNumber } from "./identity.js";
import { readLedger, type ProducedLine, serialize } from "./ledger.js";
import { type ArtifactIdentity, type Manifest, type ManifestArtifact, manifestProblems, PRODUCT_OWNER } from "./manifest.js";
import { DOCUMENTATION_PACKAGE, layoutOf, RELEASES, tarballName, WORKSPACE } from "./paths.js";
import { packageProblems } from "./safety.js";
import { changedBetween, declarationsAt, driftAt } from "./sources.js";
import { readTarball } from "./tar.js";
import { checkVersion, digestsOf } from "./version.js";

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
  /** Releases whose other (non-documentation) artifacts are carried forward byte for byte. */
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
}

const sha256 = (bytes: Buffer): string => createHash("sha256").update(bytes).digest("hex");

/** The files of a package tarball, by their path inside `package/`. */
export function tarballFiles(bytes: Buffer): Map<string, Buffer> {
  return new Map(readTarball(bytes).filter((entry) => entry.type === "file").map((entry) => [entry.path.slice("package/".length), entry.data]));
}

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

/** The generated `package.json` of the Documentation artifact (plan §1.5). */
function packageJson(version: string, dependencies: Record<string, string>): Buffer {
  const pkg = {
    name: DOCUMENTATION_PACKAGE,
    version,
    description: "The public Documentation of RDD and RDD Toolkit, in Documentation format version 1, with its validator and asset inventory.",
    license: "MIT",
    type: "module",
    private: true,
    exports: { ".": "./dist/index.js", "./package.json": "./package.json", "./rdd-artifact.json": "./rdd-artifact.json", "./documentation.json": "./documentation.json" },
    dependencies,
  };
  return Buffer.from(`${JSON.stringify(pkg, null, 2)}\n`);
}

interface Built {
  files: Map<string, Buffer>;
  tarball: string;
  integrity: string;
}

/** Assembles, checks and packs a fresh Documentation artifact in `scratch`. */
function buildArtifact(root: string, revision: string | null, scratch: string, version: string, producedBy: { release: string; commit: string }, staged?: (dir: string) => void): Built {
  const { dist, second } = freshBuild(root, revision, path.join(scratch, "build"));
  const workspacePackage = JSON.parse(readFileSync(path.join(root, WORKSPACE, "package.json"), "utf8")) as { dependencies?: Record<string, string> };
  const files = new Map<string, Buffer>();
  for (const [file, bytes] of dist) files.set(`dist/${file}`, bytes);
  for (const [file, bytes] of dataFiles(root)) files.set(file, bytes);
  files.set("package.json", packageJson(version, workspacePackage.dependencies ?? {}));
  const identity: ArtifactIdentity = { package: DOCUMENTATION_PACKAGE, version, producedBy, contracts: { documentationFormat: 1 } };
  files.set("rdd-artifact.json", Buffer.from(`${JSON.stringify(identity, null, 2)}\n`));
  const packageDirectory = path.join(scratch, "package");
  writePackage(packageDirectory, files);
  staged?.(packageDirectory);
  const onDisk = new Map(listFiles(packageDirectory).map((file) => [file, readFileSync(path.join(packageDirectory, file))]));
  if (revision !== null && second !== null) {
    const binding = bindingProblems(root, revision, onDisk, second);
    if (binding.length > 0) throw new BuildRefusal(binding);
  }
  const fresh = runFreshChecks(packageDirectory);
  const problems = [
    ...fresh.problems.map((problem) => `validator: ${JSON.stringify(problem)}`),
    ...fresh.availability.map((problem) => `availability guard: ${problem}`),
  ];
  if (problems.length > 0) throw new BuildRefusal(problems);
  const packed = pack(packageDirectory, path.join(scratch, "out"));
  if (path.basename(packed.file) !== tarballName(DOCUMENTATION_PACKAGE, version)) throw new BuildRefusal([`npm pack wrote ${path.basename(packed.file)}`]);
  const inTarball = tarballFiles(readFileSync(packed.file));
  if (JSON.stringify([...inTarball.keys()].sort()) !== JSON.stringify([...onDisk.keys()].sort()) || [...onDisk].some(([file, bytes]) => !inTarball.get(file)?.equals(bytes))) {
    throw new BuildRefusal(["the packed tarball differs from the checked package directory"]);
  }
  return { files: onDisk, tarball: packed.file, integrity: packed.integrity };
}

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
    const number = releaseNumber(release);
    if (number === null) problems.push(`${release} is not an identity presentation-<n> (no leading zero, no suffix)`);
    else if (number !== ledger.lines.length + 1) problems.push(`${release} is not the next identity: the ledger records ${ledger.lines.length}, so the next is presentation-${ledger.lines.length + 1}`);
    if (existsSync(path.join(layout.releases, release))) problems.push(`${RELEASES}/${release} already exists`);
    const dirty = dirtyPaths(root);
    if (dirty.length > 0) problems.push(`the working tree is not clean: ${dirty.slice(0, 10).join(", ")}${dirty.length > 10 ? ", …" : ""}`);
    const head = commitOf(root, "HEAD");
    const tagged = commitOf(root, `refs/tags/${release}`);
    if (!tagged) problems.push(`the tag ${release} does not exist`);
    else if (tagged !== head) problems.push(`the tag ${release} points at ${tagged}, not HEAD ${head}`);
    const source = head ?? "HEAD";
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
    if (options.documentation.mode === "carry") carry(options.documentation.release, (artifact) => artifact.kind === "documentation");
    for (const from of options.carryArtifacts ?? []) carry(from, (artifact) => artifact.kind !== "documentation");
    if (options.kind === "public-presentation") {
      for (const { artifact } of carried) if (baselines.has(artifact.producedBy.release)) problems.push(`${artifact.file} was produced by the migration baseline ${artifact.producedBy.release}, which is never eligible for public presentation`);
    }
    if (problems.length > 0) throw new Refusal(problems);

    // 3. Fresh build and binding; then the manifest and every check rule on the staged release.
    const commit = head!;
    const artifacts: ManifestArtifact[] = [];
    const tarballs = new Map<string, Buffer>();
    if (options.documentation.mode === "new") {
      const version = options.documentation.version;
      symlinkSync(path.join(root, "node_modules"), path.join(layout.staging, "node_modules"));
      const built = buildArtifact(root, commit, path.join(layout.staging, "work"), version, { release, commit }, options.seams?.staged);
      const previousLine = [...produced].reverse().find((line) => line.artifacts.some((artifact) => artifact.kind === "documentation"));
      const previousArtifact = previousLine?.artifacts.find((artifact) => artifact.kind === "documentation");
      const previous = previousArtifact ? { version: previousArtifact.version, digests: digestsOf(tarballFiles(readFileSync(path.join(layout.releases, previousLine!.release, previousArtifact.file)))) } : null;
      const decision = checkVersion(version, 1, previous, digestsOf(built.files));
      if (!decision.ok) throw new Refusal([decision.problem]);
      const file = path.basename(built.tarball);
      artifacts.push({ kind: "documentation", package: DOCUMENTATION_PACKAGE, version, file, integrity: built.integrity, producedBy: { release, commit } });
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
    const declarations = declarationsAt(root, commit);
    const line: ProducedLine = {
      release,
      status: "produced",
      kind: options.kind,
      baseline: options.baseline === true,
      source: { commit, tag: release },
      described: { revision: (described as { revision: string }).revision, label: options.label },
      productRelease: (described as { productRelease: string }).productRelease,
      methodologyVersion: (JSON.parse(readFileSync(path.join(root, WORKSPACE, "documentation.json"), "utf8")) as { methodologyVersion: string }).methodologyVersion,
      contracts: Object.fromEntries(Object.entries(contracts).sort(([a], [b]) => (a === "manifest" ? -1 : b === "manifest" ? 1 : a.localeCompare(b)))),
      artifacts,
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
    for (const artifact of artifacts) staged.push(...packageProblems(artifact.file, readTarball(tarballs.get(artifact.file)!), { name: artifact.package, version: artifact.version, kind: artifact.kind }));
    for (const artifact of artifacts) {
      for (const other of produced.flatMap((p) => p.artifacts)) {
        if (other.package === artifact.package && other.version === artifact.version && other.integrity !== artifact.integrity) staged.push(`${artifact.package}@${artifact.version} would be reused with different bytes`);
      }
    }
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
    return { release, line, directory: path.join(layout.releases, release) };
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
    const built = buildArtifact(options.root, null, scratch, version, { release: identity, commit });
    const directory = path.join(options.out, identity);
    mkdirSync(directory, { recursive: false });
    const file = path.basename(built.tarball);
    copyFileSync(built.tarball, path.join(directory, file));
    const manifest: Manifest = {
      manifestVersion: 1,
      release: identity,
      kind: "local",
      publicPresentationApproval: null,
      productRelease: `local@${commit}`,
      source: { commit, tag: null, clean },
      methodologyVersion: (JSON.parse(readFileSync(path.join(options.root, WORKSPACE, "documentation.json"), "utf8")) as { methodologyVersion: string }).methodologyVersion,
      contracts: { manifest: 1, documentationFormat: 1 },
      artifacts: [{ kind: "documentation", package: DOCUMENTATION_PACKAGE, version, file, integrity: built.integrity, producedBy: { release: identity, commit } }],
    };
    writeFileSync(path.join(directory, "manifest.json"), `${JSON.stringify(manifest, null, 2)}\n`);
    return { identity, directory, manifest };
  } finally {
    rmSync(scratch, { recursive: true, force: true });
  }
}
