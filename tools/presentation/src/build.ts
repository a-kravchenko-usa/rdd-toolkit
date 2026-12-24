// A fresh build of the Documentation artifact, bound to its producing revision, and offline packing (Story v3/004,
// plan §1.7 step 3, correction 2). The workspace's own `dist` is never used.
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import ts from "typescript";
import { gitText, showFile } from "./git.js";
import { CHANGELOG, WORKSPACE } from "./paths.js";

export class BuildRefusal extends Error {
  constructor(readonly problems: string[]) {
    super(problems.join("\n"));
  }
}

/** Compiles TypeScript files in memory with the workspace's build options; returns the output by path below `outDir`. */
function compile(rootNames: readonly string[], options: ts.CompilerOptions, rootDir: string, outDir: string): Map<string, Buffer> {
  const program = ts.createProgram(rootNames, { ...options, rootDir, outDir, noEmit: false, sourceMap: false, declarationMap: false, inlineSourceMap: false, noEmitOnError: true });
  const diagnostics = ts.getPreEmitDiagnostics(program);
  if (diagnostics.length > 0) {
    throw new BuildRefusal(diagnostics.map((d) => `compile: ${ts.flattenDiagnosticMessageText(d.messageText, "\n")}${d.file ? ` (${path.basename(d.file.fileName)})` : ""}`));
  }
  const output = new Map<string, Buffer>();
  const result = program.emit(undefined, (fileName, text) => {
    output.set(path.relative(outDir, fileName).split(path.sep).join("/"), Buffer.from(text));
  });
  if (result.emitSkipped) throw new BuildRefusal(["compile: emit skipped"]);
  return output;
}

function buildOptions(workspace: string): ts.CompilerOptions & { fileNames: string[] } {
  const config = path.join(workspace, "tsconfig.build.json");
  const parsed = ts.getParsedCommandLineOfConfigFile(config, {}, { ...ts.sys, onUnRecoverableConfigFileDiagnostic: (d) => { throw new BuildRefusal([`tsconfig: ${ts.flattenDiagnosticMessageText(d.messageText, "\n")}`]); } });
  if (!parsed) throw new BuildRefusal([`tsconfig: ${config} is unreadable`]);
  if (parsed.errors.length > 0) throw new BuildRefusal(parsed.errors.map((d) => `tsconfig: ${ts.flattenDiagnosticMessageText(d.messageText, "\n")}`));
  return { ...parsed.options, fileNames: parsed.fileNames };
}

/** The workspace's source compiled fresh, and a second, independent compile of the same files at `revision`. */
export function freshBuild(root: string, revision: string | null, scratch: string): { dist: Map<string, Buffer>; second: Map<string, Buffer> | null } {
  const workspace = path.join(root, WORKSPACE);
  const { fileNames, ...options } = buildOptions(workspace);
  const dist = compile(fileNames, options, path.join(workspace, "src"), path.join(scratch, "dist"));
  if (revision === null) return { dist, second: null };
  const headSrc = path.join(scratch, "head", "src");
  // The workspace is an ES module package; the extracted copy needs the same marker to compile identically.
  mkdirSync(path.dirname(headSrc), { recursive: true });
  writeFileSync(path.join(scratch, "head", "package.json"), `${JSON.stringify({ type: "module" })}\n`);
  const listed = gitText(root, ["ls-tree", "-r", "--name-only", revision, `${WORKSPACE}/src/`]).split("\n").filter(Boolean);
  const rootNames: string[] = [];
  for (const file of listed) {
    const target = path.join(headSrc, file.slice(`${WORKSPACE}/src/`.length));
    mkdirSync(path.dirname(target), { recursive: true });
    writeFileSync(target, showFile(root, revision, file)!);
    if (file.endsWith(".ts")) rootNames.push(target);
  }
  const second = compile(rootNames, options, headSrc, path.join(scratch, "head", "dist"));
  return { dist, second };
}

/** Every file below `directory`, by its POSIX path relative to it. */
export function listFiles(directory: string, prefix = ""): string[] {
  const out: string[] = [];
  for (const entry of readdirSync(path.join(directory, prefix), { withFileTypes: true })) {
    const relative = prefix ? `${prefix}/${entry.name}` : entry.name;
    if (entry.isDirectory()) out.push(...listFiles(directory, relative));
    else out.push(relative);
  }
  return out.sort();
}

/**
 * The package's data files, read from the workspace: `documentation.json`, `content/**`, `media/**`, `LICENSE`, and the repository's
 * changelog. The changelog is no page: nothing reads it as content. Without one, the package is made without it.
 */
export function dataFiles(root: string): Map<string, Buffer> {
  const workspace = path.join(root, WORKSPACE);
  const files = new Map<string, Buffer>();
  for (const name of ["documentation.json", "LICENSE"]) files.set(name, readFileSync(path.join(workspace, name)));
  for (const directory of ["content", "media"]) for (const file of listFiles(workspace, directory)) files.set(file, readFileSync(path.join(workspace, file)));
  const changelog = path.join(root, CHANGELOG);
  if (existsSync(changelog)) files.set(CHANGELOG, readFileSync(changelog));
  return files;
}

/**
 * The binding check: every data file equals `git show <revision>:public-documentation/<path>`, the revision holds no
 * other data file, the changelog equals the revision's own, and the second compile equals the packed `dist` byte for byte.
 */
export function bindingProblems(root: string, revision: string, packageFiles: ReadonlyMap<string, Buffer>, second: ReadonlyMap<string, Buffer>): string[] {
  const problems: string[] = [];
  const committed = gitText(root, ["ls-tree", "-r", "--name-only", revision, `${WORKSPACE}/content/`, `${WORKSPACE}/media/`])
    .split("\n")
    .filter(Boolean)
    .map((file) => file.slice(WORKSPACE.length + 1));
  const data = [...packageFiles.keys()].filter((file) => file === "documentation.json" || file === "LICENSE" || file.startsWith("content/") || file.startsWith("media/"));
  for (const file of data) {
    const head = showFile(root, revision, `${WORKSPACE}/${file}`);
    if (!head || !head.equals(packageFiles.get(file)!)) problems.push(`binding: package/${file} differs from ${WORKSPACE}/${file} at ${revision}`);
  }
  for (const file of committed) if (!packageFiles.has(file)) problems.push(`binding: ${WORKSPACE}/${file} at ${revision} is missing from the package`);
  const changelog = showFile(root, revision, CHANGELOG);
  const packedChangelog = packageFiles.get(CHANGELOG);
  if (packedChangelog && !changelog?.equals(packedChangelog)) problems.push(`binding: package/${CHANGELOG} differs from ${CHANGELOG} at ${revision}`);
  if (!packedChangelog && changelog) problems.push(`binding: ${CHANGELOG} at ${revision} is missing from the package`);
  const dist = [...packageFiles.keys()].filter((file) => file.startsWith("dist/"));
  const expected = [...second.keys()].map((file) => `dist/${file}`).sort();
  if (JSON.stringify(dist.sort()) !== JSON.stringify(expected)) problems.push(`binding: package/dist holds ${dist.length} files; the independent compile of ${revision} gives ${expected.length}`);
  for (const [file, bytes] of second) {
    const packed = packageFiles.get(`dist/${file}`);
    if (packed && !packed.equals(bytes)) problems.push(`binding: package/dist/${file} differs from the independent compile of ${revision}`);
  }
  return problems;
}

/** Writes a package directory from its files. */
export function writePackage(directory: string, files: ReadonlyMap<string, Buffer>): void {
  for (const [file, bytes] of files) {
    const target = path.join(directory, file);
    mkdirSync(path.dirname(target), { recursive: true });
    writeFileSync(target, bytes);
  }
}

/** The environment for child npm runs: the caller's, without npm's own run-time settings (an `npm test` parent sets them). */
export function npmEnvironment(): NodeJS.ProcessEnv {
  const env: NodeJS.ProcessEnv = {};
  for (const [key, value] of Object.entries(process.env)) if (!/^npm_(config|lifecycle|package|command|execpath|node_execpath)/i.test(key)) env[key] = value;
  return { ...env, npm_config_offline: "true", npm_config_audit: "false", npm_config_fund: "false", npm_config_update_notifier: "false" };
}

export const sriOf = (bytes: Buffer): string => `sha512-${createHash("sha512").update(bytes).digest("base64")}`;

/** `npm pack --ignore-scripts` offline; returns the tarball's path and integrity after checking npm's value. */
export function pack(packageDirectory: string, destination: string): { file: string; integrity: string } {
  mkdirSync(destination, { recursive: true });
  const result = spawnSync("npm", ["pack", "--ignore-scripts", "--json", "--offline", "--pack-destination", destination], { cwd: packageDirectory, encoding: "utf8", env: npmEnvironment() });
  if (result.status !== 0) throw new BuildRefusal([`npm pack failed: ${result.stderr.trim()}`]);
  const reported = (JSON.parse(result.stdout) as { filename: string; integrity: string }[])[0];
  if (!reported) throw new BuildRefusal(["npm pack reported nothing"]);
  const file = path.join(destination, reported.filename);
  const integrity = sriOf(readFileSync(file));
  if (integrity !== reported.integrity) throw new BuildRefusal([`npm pack reported ${reported.integrity}; the tarball's SHA-512 is ${integrity}`]);
  return { file, integrity };
}

/** Runs the fresh package's validator and availability guard in a process of its own, on the package's own data. */
export function runFreshChecks(packageDirectory: string): { problems: unknown[]; availability: string[]; inventory: number } {
  const code = `
    import { readdirSync, readFileSync } from "node:fs";
    import path from "node:path";
    import { pathToFileURL } from "node:url";
    const dir = process.argv[1];
    const list = (p) => readdirSync(path.join(dir, p), { recursive: true, withFileTypes: true }).filter((e) => e.isFile()).map((e) => path.relative(dir, path.join(e.parentPath, e.name)).split(path.sep).join("/")).sort();
    const files = {};
    for (const f of list("content")) files[f] = readFileSync(path.join(dir, f), "utf8");
    const input = { documentation: JSON.parse(readFileSync(path.join(dir, "documentation.json"), "utf8")), files, media: list("media") };
    const pkg = await import(pathToFileURL(path.join(dir, "dist/index.js")).href);
    const guard = await import(pathToFileURL(path.join(dir, "dist/availability.js")).href);
    const problems = pkg.validate(input);
    process.stdout.write(JSON.stringify({ problems, availability: guard.availabilityProblems(files), inventory: problems.length === 0 ? pkg.assetInventory(input).length : 0 }));
  `;
  const result = spawnSync(process.execPath, ["--input-type=module", "-e", code, packageDirectory], { encoding: "utf8" });
  if (result.status !== 0) throw new BuildRefusal([`the fresh package's checks could not run: ${result.stderr.trim()}`]);
  return JSON.parse(result.stdout) as { problems: unknown[]; availability: string[]; inventory: number };
}

export function npmVersion(): string {
  const result = spawnSync("npm", ["--version"], { encoding: "utf8", env: npmEnvironment() });
  return result.stdout.trim();
}
