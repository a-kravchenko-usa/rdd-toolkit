// The provenance step of a release that holds the presentation artifact (Story v3/005, Slice 9; FR-051, plan §6.2): evidence that RDD Studio's page
// at the source revision is built from exactly the package content in that artifact's tarball. "The same commit" is not evidence; two builds are.
//
// - Build A is the page as shipped: Studio's page at the revision, with the package compiled from the revision by its own build script.
// - Build B is the same page with `@rdd-toolkit/presentation` taken from the extracted tarball instead.
// - (i) Input identity: every module of the package that Build A loaded is in the tarball at the same path with the same bytes, and Build B loaded
//   exactly that set, from the tarball and from nowhere else.
// - (ii) Output identity: the two builds write the same files, byte for byte: `index.html`, `assets/first-paint.js`, `assets/studio.js` and
//   `assets/studio.css`.
//
// Both builds are `tools/distribution`'s own `buildPage` (one implementation), with an observer that records every module the build loads. Nothing
// is normalized: a difference refuses. Everything is written below `scratch`; Git is only read.
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readdirSync, readFileSync, realpathSync, rmSync, symlinkSync } from "node:fs";
import path from "node:path";
import { BuildRefusal, writePackage } from "./build.js";
import { tarballFiles } from "./builder.js";
import { INPUTS, revisionFiles, workingFiles } from "./builders/presentation.js";
import { gitText } from "./git.js";
import { PRESENTATION_WORKSPACE } from "./paths.js";

/** Studio's application and the configuration its page build reads, besides the package's own inputs. */
export const STUDIO = "apps/studio";
const STUDIO_INPUTS = [`${STUDIO}/`, "tsconfig.base.json"];
/** The page's files whose digests are recorded, as `buildPage` names them below `page/`. */
export const PAGE_FILES = ["index.html", "assets/first-paint.js", "assets/studio.js", "assets/studio.css"] as const;

export interface StudioBuild {
  /** `assets/first-paint.js` is absent only in the lines of the releases up to v3.1.0, which were written without its digest (Issue Q-084). */
  page: Record<Exclude<(typeof PAGE_FILES)[number], "assets/first-paint.js">, string> & { "assets/first-paint.js"?: string };
  /** How many modules of the package the page is built from. */
  inputs: number;
  /** SHA-256 over those modules, each as `<path in the package>\0<SHA-256 of its bytes>\n`, in path order. */
  inputsDigest: string;
}

export interface ProvenanceEvidence {
  studioBuiltFrom: { package: string; integrity: string };
  studioBuild: StudioBuild;
  /** The package's modules Build A loaded, by their path inside the package, with each one's SHA-256. */
  inputs: Map<string, string>;
}

/** What a build of the page observed: the files it wrote and every file it loaded, by real path. */
interface Observed {
  files: ReadonlyMap<string, Buffer>;
  loaded: Set<string>;
}

type BuildPage = (studioDirectory: string, packedPage: string, observers?: readonly unknown[]) => Promise<{ files: ReadonlyMap<string, Buffer> }>;

const sha256 = (bytes: Buffer | string): string => createHash("sha256").update(bytes).digest("hex");

/** Studio's sources at `revision`, or in the working tree (tracked and untracked files that Git does not ignore) when `revision` is null. */
function studioFiles(root: string, revision: string | null): Map<string, Buffer> {
  if (revision !== null) return revisionFiles(root, revision, STUDIO_INPUTS);
  const listed = gitText(root, ["ls-files", "-z", "--cached", "--others", "--exclude-standard", "--", ...STUDIO_INPUTS.map((input) => input.replace(/\/$/, ""))]).split("\0").filter(Boolean);
  const files = new Map<string, Buffer>();
  for (const file of listed) if (existsSync(path.join(root, file))) files.set(file, readFileSync(path.join(root, file)));
  if (![...files.keys()].some((file) => file.startsWith(`${STUDIO}/`))) throw new BuildRefusal([`provenance: ${STUDIO} does not exist in the working tree`]);
  return files;
}

/** A `node_modules` of real directories: every package of `root`'s links to it, except `@rdd-toolkit`, which holds only the presentation link. */
function consumerModules(root: string, directory: string): string {
  const modules = path.join(directory, "node_modules");
  mkdirSync(path.join(modules, "@rdd-toolkit"), { recursive: true });
  for (const entry of readdirSync(path.join(root, "node_modules"))) {
    if (entry !== "@rdd-toolkit") symlinkSync(path.join(root, "node_modules", entry), path.join(modules, entry));
  }
  return path.join(modules, "@rdd-toolkit", "presentation");
}

async function observedBuild(buildPage: BuildPage, studio: string): Promise<Observed> {
  const loaded = new Set<string>();
  const observer = {
    name: "rdd-provenance-observer",
    enforce: "pre",
    load(id: string): null {
      const file = id.split("?")[0]!;
      if (!file.startsWith("\0") && path.isAbsolute(file)) loaded.add(file);
      return null;
    },
  };
  const built = await buildPage(studio, "page", [observer]);
  const files = new Map<string, Buffer>();
  for (const [name, bytes] of built.files) files.set(name.replace(/^page\//, ""), bytes);
  return { files, loaded };
}

const under = (file: string, directory: string): boolean => file.startsWith(`${directory}${path.sep}`);

/**
 * Runs the provenance step for the presentation artifact `tarball`, whose manifest identity is `artifact`, against Studio's page at `revision` (the
 * working tree when null). Throws a `BuildRefusal` naming every difference; returns the evidence to record otherwise. `scratch` is created, used and
 * removed.
 */
export async function verifyProvenance(options: { root: string; revision: string | null; tarball: Buffer; artifact: { package: string; integrity: string }; scratch: string; carried?: boolean }): Promise<ProvenanceEvidence> {
  const { root, revision } = options;
  const at = revision ?? "the working tree";
  mkdirSync(options.scratch, { recursive: true });
  const scratch = realpathSync(options.scratch);
  const tree = path.join(scratch, "tree");
  const artifactRoot = path.join(scratch, "artifact");
  try {
    // The tree: Studio and the package's inputs at the revision; the package compiled from them by its own build script.
    const inputs = revision === null ? workingFiles(root, INPUTS) : revisionFiles(root, revision, INPUTS);
    writePackage(tree, new Map([...inputs, ...studioFiles(root, revision)]));
    const link = consumerModules(root, tree);
    const compiled = spawnSync(process.execPath, [path.join(tree, PRESENTATION_WORKSPACE, "scripts", "build.mjs")], { cwd: tree, encoding: "utf8" });
    if (compiled.status !== 0) throw new BuildRefusal([`provenance: the package does not compile at ${at}: ${(compiled.stderr || compiled.stdout).trim().split(`${tree}${path.sep}`).join("")}`]);
    // The artifact, extracted where no `node_modules` is on its path, with its dependencies resolving from the repository's.
    const packed = tarballFiles(options.tarball);
    writePackage(path.join(artifactRoot, "package"), packed);
    symlinkSync(path.join(root, "node_modules"), path.join(scratch, "node_modules"));

    const workspacePackage = path.join(tree, PRESENTATION_WORKSPACE);
    const extracted = path.join(artifactRoot, "package");
    const specifier = "@rdd-toolkit/distribution-tools/dist/page.js";
    const { buildPage } = (await import(specifier)) as { buildPage: BuildPage };
    const build = async (from: string, which: string): Promise<Observed> => {
      symlinkSync(from, link);
      try {
        return await observedBuild(buildPage, path.join(tree, STUDIO));
      } catch (error) {
        const problems = [`provenance (ii): Studio's page does not build ${which}: ${error instanceof Error ? error.message : String(error)}`];
        if (options.carried) problems.push("the carried presentation artifact is no longer what Studio's page is built from: produce a new presentation artifact");
        throw new BuildRefusal(problems);
      } finally {
        rmSync(link);
      }
    };
    const a = await build(workspacePackage, `at ${at}`);
    const b = await build(extracted, "from the artifact");

    const problems: string[] = [];
    const relativeIn = (directory: string, files: Set<string>): Map<string, string> => new Map([...files].filter((file) => under(file, directory)).map((file) => [path.relative(directory, file).split(path.sep).join("/"), file]));
    const stray = (observed: Observed, own: string): string[] => [...observed.loaded].filter((file) => !under(file, own) && (/[\\/]packages[\\/]presentation[\\/]/.test(file) || /[\\/]@rdd-toolkit[\\/]presentation[\\/]/.test(file)));
    const fromWorkspace = relativeIn(workspacePackage, a.loaded);
    const fromArtifact = relativeIn(extracted, b.loaded);
    if (fromWorkspace.size === 0) problems.push(`provenance: Studio's page at ${at} loads no module of the package`);
    for (const file of stray(a, workspacePackage)) problems.push(`provenance (i): Build A loaded ${file}, which is not the package compiled at ${at}`);
    for (const file of stray(b, extracted)) problems.push(`provenance (i): Build B loaded ${file}, which is not in the artifact`);
    if ([...b.loaded].some((file) => under(file, workspacePackage))) problems.push("provenance (i): Build B loaded a module of the compiled package instead of the artifact");
    // (i) Input identity.
    const digests = new Map<string, string>();
    for (const [file, real] of fromWorkspace) {
      const inTarball = packed.get(file);
      const bytes = readFileSync(real);
      digests.set(file, sha256(bytes));
      if (inTarball === undefined) problems.push(`provenance (i): Studio's page at ${at} is built from package/${file}, which the artifact does not hold`);
      else if (!inTarball.equals(bytes)) problems.push(`provenance (i): package/${file} differs from the module Studio's page at ${at} is built from`);
    }
    const setOf = (map: Map<string, string>): string => JSON.stringify([...map.keys()].sort());
    if (setOf(fromWorkspace) !== setOf(fromArtifact)) {
      const missing = [...fromWorkspace.keys()].filter((file) => !fromArtifact.has(file));
      const extra = [...fromArtifact.keys()].filter((file) => !fromWorkspace.has(file));
      problems.push(`provenance (i): Build B loaded another set of the package's modules than Build A (only in A: ${missing.join(", ") || "none"}; only in B: ${extra.join(", ") || "none"})`);
    }
    // (ii) Output identity.
    for (const name of PAGE_FILES) if (!a.files.has(name)) problems.push(`provenance (ii): Build A wrote no ${name}`);
    const names = (observed: Observed): string => JSON.stringify([...observed.files.keys()].sort());
    if (names(a) !== names(b)) problems.push(`provenance (ii): the builds wrote other files: ${names(a)} and ${names(b)}`);
    for (const [name, bytes] of a.files) {
      const other = b.files.get(name);
      if (other !== undefined && !other.equals(bytes)) problems.push(`provenance (ii): ${name} built from the artifact differs from ${name} built at ${at}`);
    }
    if (problems.length > 0) {
      if (options.carried) problems.push("the carried presentation artifact is no longer what Studio's page is built from: produce a new presentation artifact");
      throw new BuildRefusal(problems);
    }
    const ordered = [...digests].sort(([x], [y]) => (x < y ? -1 : x > y ? 1 : 0));
    return {
      studioBuiltFrom: { package: options.artifact.package, integrity: options.artifact.integrity },
      studioBuild: {
        page: Object.fromEntries(PAGE_FILES.map((name) => [name, sha256(a.files.get(name)!)])) as StudioBuild["page"],
        inputs: ordered.length,
        inputsDigest: sha256(ordered.map(([file, digest]) => `${file}\0${digest}\n`).join("")),
      },
      inputs: new Map(ordered),
    };
  } finally {
    rmSync(scratch, { recursive: true, force: true });
  }
}
