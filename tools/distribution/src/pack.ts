import type { ChildProcess } from "node:child_process";
import { accessSync, closeSync, constants, existsSync, fstatSync, linkSync, lstatSync, mkdtempSync, openSync, readFileSync, readdirSync, rmSync, rmdirSync, statSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { stageCandidate } from "./assemble.js";
import type { AssemblerHooks } from "./assemble.js";
import { checkChangelog } from "./changelog.js";
import type { Contract } from "./contract.js";
import { ToolFailure } from "./errors.js";
import { sha256OfBytes } from "./inventory.js";
import { KIND_LABELS } from "./package-json.js";
import type { BuildKind } from "./package-json.js";
import type { ScanContext } from "./scan.js";
import { readArchive } from "./tar.js";
import { verifyTarball } from "./verify.js";
import type { VerifyReport } from "./verify.js";
import { repositorySource } from "./source.js";

/** Name prefix of every staging area this command creates. */
export const STAGING_PREFIX = "rdd-toolkit-pack-";
/** The top-level entries of a staging area that the run creates itself. Anything else is foreign. */
export const OWNED_ENTRIES = ["package", "npm-env", "out"] as const;
/** The test-only environment variable that pauses a run (`<point>:<handshake file>`). */
export const PAUSE_VARIABLE = "RDD_DISTRIBUTION_TEST_PAUSE";
export const PAUSE_POINTS = ["emit", "verify", "before-publication", "after-link", "before-cleanup"] as const;
export type PausePoint = (typeof PAUSE_POINTS)[number];

export interface PackOptions {
  readonly repository: string;
  readonly contract: Contract;
  readonly contractDirectory: string;
  /** The caller-chosen output directory: it must exist and be writable. */
  readonly out: string;
  /** What the build is for. Default: a test build. */
  readonly kind?: BuildKind;
  /** Where the staging area is created. Defaults to the operating system's temporary directory. It must share a device with `out`. */
  readonly stagingRoot?: string;
  readonly scanContext: ScanContext;
  readonly stdout: (text: string) => void;
  readonly stderr: (text: string) => void;
  readonly hooks?: AssemblerHooks;
  /** Signals the run handles. Default: SIGINT, SIGTERM, SIGHUP. */
  readonly signals?: readonly NodeJS.Signals[];
}

const EXIT_FOR_SIGNAL: Readonly<Record<string, number>> = { SIGINT: 130, SIGTERM: 143, SIGHUP: 129 };

/** The Toolkit version from its single declaration in the repository. */
function toolkitVersion(options: PackOptions): string {
  const bytes = repositorySource(options.repository)(options.contract.descriptor.versionSource);
  let version: unknown;
  try {
    version = (JSON.parse(bytes?.toString("utf8") ?? "") as { version?: unknown }).version;
  } catch {
    version = undefined;
  }
  if (typeof version !== "string" || version === "") throw new ToolFailure(`the Toolkit version cannot be read from ${options.contract.descriptor.versionSource}`);
  return version;
}

/** The five ways the published path can differ from the verified file (plan §4.6). */
export type PublicationOutcome =
  | { readonly kind: "verified" }
  | { readonly kind: "modified" }
  | { readonly kind: "replaced" }
  | { readonly kind: "removed" }
  | { readonly kind: "unreadable"; readonly code: string };

/** What the path holds now, compared with the staged file the run keeps open. */
export function classifyPublication(published: string, stagedIdentity: { dev: number; ino: number }, stagedSha256: string): PublicationOutcome {
  let stat;
  try {
    stat = lstatSync(published);
  } catch (error) {
    const code = (error as NodeJS.ErrnoException).code ?? "unknown";
    return code === "ENOENT" ? { kind: "removed" } : { kind: "unreadable", code };
  }
  if (stat.dev !== stagedIdentity.dev || stat.ino !== stagedIdentity.ino || !stat.isFile()) return { kind: "replaced" };
  let bytes: Buffer;
  try {
    bytes = readFileSync(published);
  } catch (error) {
    return { kind: "unreadable", code: (error as NodeJS.ErrnoException).code ?? "unknown" };
  }
  return sha256OfBytes(bytes) === stagedSha256 ? { kind: "verified" } : { kind: "modified" };
}

function outcomeMessage(outcome: PublicationOutcome, published: string): string {
  switch (outcome.kind) {
    case "verified":
      return "published and verified";
    case "modified":
      return `modified after publication: the file at ${published} no longer has the verified SHA-256`;
    case "replaced":
      return `replaced after publication by another file: the file at ${published} is not the file this run published`;
    case "removed":
      return `removed after publication: nothing is at ${published} now`;
    case "unreadable":
      return `cannot be read after publication (${outcome.code}): ${published}`;
  }
}

class Interrupted extends Error {
  constructor(readonly signal: NodeJS.Signals) {
    super(`interrupted by ${signal}`);
  }
}

function sleep(milliseconds: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, milliseconds));
}

function pausePointOf(): { point: string; handshake: string } | undefined {
  const raw = process.env[PAUSE_VARIABLE];
  if (raw === undefined) return undefined;
  const cut = raw.indexOf(":");
  if (cut < 1) return undefined;
  return { point: raw.slice(0, cut), handshake: raw.slice(cut + 1) };
}

/** Removes what this run created in its staging area; returns the foreign entries it found (and left). */
function cleanUp(staging: string, created: ReadonlySet<string>): { foreign: string[]; failed: boolean } {
  let failed = false;
  for (const name of OWNED_ENTRIES) {
    if (!created.has(name)) continue;
    try {
      rmSync(path.join(staging, name), { recursive: true, force: true });
    } catch {
      failed = true;
    }
  }
  let foreign: string[] = [];
  try {
    foreign = readdirSync(staging).filter((name) => !(OWNED_ENTRIES as readonly string[]).includes(name));
    if (foreign.length === 0 && !failed) rmdirSync(staging);
  } catch {
    failed = true;
  }
  return { foreign, failed };
}

/**
 * The packing command (FR-001, FR-002; plan §4.6). Builds and verifies the candidate in a staging
 * area of its own, then publishes the exact staged bytes to the output directory with one atomic,
 * non-replacing hard link, and reports honestly what it finds there afterwards. It never
 * overwrites, truncates, renames or deletes anything it did not create. A publication build (Story v3.1/006) is first held to
 * the changelog's form for the Toolkit version, before anything is built, and prints that version's section last. Returns the exit code:
 * 0 published and verified; 1 a refusal, a failure or a post-publication mismatch; 128 plus the
 * signal number when a handled signal arrives before publication.
 */
export async function runPack(options: PackOptions): Promise<number> {
  const { out } = options;
  try {
    if (!statSync(out).isDirectory()) throw new Error("not a directory");
    accessSync(out, constants.W_OK);
  } catch {
    options.stderr(`distribution-tools: error: the output directory ${path.basename(out)} must exist and be writable; it was not created\n`);
    return 1;
  }
  const stagingRoot = options.stagingRoot ?? os.tmpdir();
  try {
    if (statSync(stagingRoot).dev !== statSync(out).dev) {
      options.stderr("distribution-tools: error: the staging area and the output directory are on different filesystems, so an atomic, non-replacing publication is impossible; choose --staging-root on the output's filesystem\n");
      return 1;
    }
  } catch {
    options.stderr("distribution-tools: error: the staging root cannot be read\n");
    return 1;
  }

  const kind = options.kind ?? "test";
  // The changelog stops a publication build before anything is built; a test build never looks at it.
  let section: string | undefined;
  if (kind === "publication") {
    const changelog = checkChangelog(repositorySource(options.repository)("CHANGELOG.md"), toolkitVersion(options));
    if (!changelog.ok) {
      options.stderr("distribution-tools: error: CHANGELOG.md is not ready for a publication; nothing was built or published\n");
      for (const problem of changelog.problems) options.stderr(`  ${problem}\n`);
      return 1;
    }
    section = changelog.section;
  }

  const staging = mkdtempSync(path.join(stagingRoot, `${STAGING_PREFIX}${new Date().toISOString().replace(/[:.]/g, "-")}-${String(process.pid)}-`));
  const created = new Set<string>(OWNED_ENTRIES);
  let arrived: NodeJS.Signals | undefined;
  let child: ChildProcess | undefined;
  let published = false;
  const handlers = (options.signals ?? ["SIGINT", "SIGTERM", "SIGHUP"]).map((signal) => {
    const handler = (): void => {
      arrived ??= signal;
      if (!published) child?.kill("SIGTERM");
    };
    process.on(signal, handler);
    return [signal, handler] as const;
  });
  const checkpoint = (): void => {
    if (arrived !== undefined && !published) throw new Interrupted(arrived);
  };
  const pause = async (point: PausePoint): Promise<void> => {
    checkpoint();
    const hook = pausePointOf();
    if (hook?.point !== point) return;
    writeFileSync(hook.handshake, point);
    while (!existsSync(`${hook.handshake}.release`)) {
      checkpoint();
      await sleep(10);
    }
  };

  const finish = (code: number): number => {
    for (const [signal, handler] of handlers) process.off(signal, handler);
    return code;
  };

  let stagedFd: number | undefined;
  try {
    await pause("emit");
    const candidate = await stageCandidate({
      repository: options.repository,
      contract: options.contract,
      stagingDirectory: staging,
      contractDirectory: options.contractDirectory,
      kind,
      ...(options.hooks === undefined ? {} : { hooks: options.hooks }),
      onChild: (started) => void (child = started),
    });
    checkpoint();
    await pause("verify");
    const bytes = readFileSync(candidate.tarballPath);
    const report: VerifyReport = verifyTarball({
      tarball: bytes,
      expectedSha256: candidate.sha256,
      expectedKind: kind,
      contract: options.contract,
      source: repositorySource(options.repository),
      scanContext: options.scanContext,
    });
    if (!report.ok) {
      const failed = report.steps.filter((step) => step.status === "failed");
      options.stderr(`distribution-tools: error: the staged candidate does not satisfy the contract; nothing was published\n`);
      for (const step of failed) for (const finding of step.findings) options.stderr(`  ${step.id}: ${finding.code}${finding.path === undefined ? "" : ` ${finding.path}`}: ${finding.message}\n`);
      const cleaned = cleanUp(staging, created);
      if (cleaned.failed || cleaned.foreign.length > 0) options.stderr(`staging area kept: ${staging}\n`);
      return finish(1);
    }

    stagedFd = openSync(candidate.tarballPath, "r");
    const stagedIdentity = fstatSync(stagedFd);
    const finalPath = path.join(out, candidate.tarballName);
    await pause("before-publication");
    try {
      linkSync(candidate.tarballPath, finalPath);
    } catch (error) {
      const code = (error as NodeJS.ErrnoException).code;
      options.stderr(
        code === "EEXIST"
          ? `distribution-tools: error: ${candidate.tarballName} already exists in the output directory; nothing was changed or published\n`
          : `distribution-tools: error: the candidate cannot be published (${code ?? "unknown error"}); nothing was published\n`,
      );
      const cleaned = cleanUp(staging, created);
      if (cleaned.failed || cleaned.foreign.length > 0) options.stderr(`staging area kept: ${staging}\n`);
      return finish(1);
    }
    published = true;

    await pause("after-link");
    const outcome = classifyPublication(finalPath, { dev: stagedIdentity.dev, ino: stagedIdentity.ino }, candidate.sha256);
    const lines = [
      `path ${finalPath}`,
      `name ${options.contract.descriptor.package.name}`,
      `version ${JSON.parse(candidate.files.get("package.json")?.toString("utf8") ?? "{}").version as string}`,
      `size ${String(candidate.size)}`,
      `files ${String(readArchive(bytes).length)}`,
      `sha256 ${candidate.sha256}`,
      `kind ${KIND_LABELS[kind]}`,
    ];
    options.stdout(`${lines.join("\n")}\n`);
    options.stdout(`${outcomeMessage(outcome, finalPath)}\n`);
    if (arrived !== undefined) options.stdout(`a ${arrived} signal arrived after publication; the outcome above is unchanged\n`);
    if (outcome.kind !== "verified") options.stderr(`the file at ${finalPath} is not the verified artifact and must not be used; this run did not remove it\n`);

    await pause("before-cleanup");
    if (stagedFd !== undefined) closeSync(stagedFd);
    stagedFd = undefined;
    const cleaned = cleanUp(staging, created);
    if (cleaned.foreign.length > 0) options.stdout(`staging area kept: ${staging} (contains entries this run did not create)\n`);
    else if (cleaned.failed) options.stdout(`warning: staging area could not be removed: ${staging}\n`);
    // The section is the last output, for the Product Owner to read before publishing.
    if (section !== undefined && outcome.kind === "verified") options.stdout(`${section}\n`);
    return finish(outcome.kind === "verified" ? 0 : 1);
  } catch (error) {
    if (stagedFd !== undefined) closeSync(stagedFd);
    const cleaned = cleanUp(staging, created);
    const note = cleaned.failed || cleaned.foreign.length > 0 ? `staging area kept: ${staging}\n` : "";
    if (error instanceof Interrupted) {
      options.stderr(`distribution-tools: interrupted by ${error.signal}; nothing was published\n${note}`);
      return finish(EXIT_FOR_SIGNAL[error.signal] ?? 130);
    }
    if (arrived !== undefined && !published) {
      options.stderr(`distribution-tools: interrupted by ${arrived}; nothing was published\n${note}`);
      return finish(EXIT_FOR_SIGNAL[arrived] ?? 130);
    }
    if (error instanceof ToolFailure) {
      options.stderr(`distribution-tools: error: ${error.message}; nothing was published\n${note}`);
      return finish(1);
    }
    for (const [signal, handler] of handlers) process.off(signal, handler);
    throw error;
  }
}

/** Creates nothing; used by tests to name the staging areas a root holds. */
export function stagingAreasIn(root: string): string[] {
  return readdirSync(root).filter((name) => name.startsWith(STAGING_PREFIX)).sort();
}

