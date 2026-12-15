import { spawn } from "node:child_process";
import { createHash } from "node:crypto";
import { chmodSync, existsSync, readdirSync, readFileSync, statSync, symlinkSync, writeFileSync } from "node:fs";
import path from "node:path";
import { LOOPBACK_SANDBOX_PROFILE } from "./isolation.js";
import type { StudioCheck, StudioChecksInput } from "./studio-run.js";
import { httpGet, openWire } from "./terminal-run.js";
import type { Wire } from "./terminal-run.js";

// The verification of Studio's document workspace from an installed package (Story v2/005, slice 11, FR-045, AC-057; gate PA-1, finding F-5).
//
// These checks run INSIDE the loopback-only network block (documents need no /bin/ps, unlike terminals), driven by a client that sends the bytes the
// page would send: no browser, no agent. They cover the installed package only: open, save, conflict, link check, the theme, the refusals, nothing
// printed, a project that changed in exactly the expected places, and the installed variant of SC-005 (Studio stopped, a lost capability). They
// make no claim about what a browser shows; the page's rendering is not driven here.

const sleep = (ms: number): Promise<void> => new Promise((resolve) => setTimeout(resolve, ms));
export const sha256 = (bytes: Buffer): string => createHash("sha256").update(bytes).digest("hex");

export const FRAME = { content: 2, conflict: 3, save: 16 } as const;

export interface Frame {
  readonly kind: number;
  readonly header: Record<string, unknown>;
  readonly body: Buffer;
}

export function decode(data: Buffer): Frame | undefined {
  if (data.length < 5 || data[0] === 1) return undefined;
  const length = data.readUInt32BE(1);
  if (5 + length > data.length) return undefined;
  try {
    return { kind: data[0] as number, header: JSON.parse(data.subarray(5, 5 + length).toString("utf8")) as Record<string, unknown>, body: data.subarray(5 + length) };
  } catch {
    return undefined;
  }
}

export function saveFrame(id: number, file: string, base: string, text: string): Buffer {
  const header = Buffer.from(JSON.stringify({ id, path: file, base }), "utf8");
  const prefix = Buffer.alloc(5);
  prefix[0] = FRAME.save;
  prefix.writeUInt32BE(header.length, 1);
  return Buffer.concat([prefix, header, Buffer.from(text, "utf8")]);
}

/** Every file beneath `root` with the SHA-256 of its bytes (a directory is "d"); symbolic links are recorded as such and never followed. */
export function digests(root: string): Map<string, string> {
  const found = new Map<string, string>();
  const walk = (directory: string): void => {
    for (const entry of readdirSync(directory, { withFileTypes: true })) {
      const full = path.join(directory, entry.name);
      const relative = path.relative(root, full);
      if (entry.isSymbolicLink()) found.set(relative, "l");
      else if (entry.isDirectory()) {
        found.set(relative, "d");
        walk(full);
      } else if (entry.isFile()) found.set(relative, sha256(readFileSync(full)));
    }
  };
  walk(root);
  return found;
}

export interface Session {
  readonly wire: Wire;
  readonly cookie: string;
  readonly capability: string;
  readonly port: number;
}

export interface Launched {
  readonly child: ReturnType<typeof spawn>;
  readonly output: () => string;
  readonly errors: () => string;
  readonly done: Promise<{ code: number | null; signal: NodeJS.Signals | null }>;
  readonly port: number;
  readonly cookie: string;
  readonly ticket: string;
}

export async function launch(input: StudioChecksInput, env: NodeJS.ProcessEnv, profile: string | undefined): Promise<Launched> {
  const node = input.node ?? process.execPath;
  const argv = [input.script, "--cwd", input.project, "studio", "--no-open"];
  const [command, args] = profile !== undefined ? ["/usr/bin/sandbox-exec", ["-p", profile, node, ...argv]] : [node, argv];
  const child = spawn(command, args, { cwd: input.unrelatedDirectory, env, stdio: ["ignore", "pipe", "pipe"] });
  let stdout = "";
  let stderr = "";
  child.stdout?.setEncoding("utf8").on("data", (chunk: string) => (stdout += chunk));
  child.stderr?.setEncoding("utf8").on("data", (chunk: string) => (stderr += chunk));
  const done = new Promise<{ code: number | null; signal: NodeJS.Signals | null }>((resolve) => child.on("close", (code, signal) => resolve({ code, signal })));
  for (let waited = 0; waited < 15_000 && !/Press Ctrl-C to stop Studio\./.test(stdout); waited += 20) await sleep(20);
  const address = /^Address: (http:\/\/127\.0\.0\.1:(\d+)\/)$/m.exec(stdout);
  const link = /^Open this address in your browser to start \(it works once\): (http:\/\/127\.0\.0\.1:\d+\/launch\?key=[A-Za-z0-9_-]{43})$/m.exec(stdout);
  const port = Number(address?.[2] ?? 0);
  if (port === 0 || link?.[1] === undefined) {
    child.kill("SIGKILL");
    throw new Error(`Studio did not report that it serves: ${stdout.slice(0, 200)} ${stderr.slice(0, 200)}`);
  }
  const url = new URL(link[1]);
  const reply = await httpGet(port, url.pathname + url.search, ["Sec-Fetch-Site: none"]);
  const cookie = (reply.headers.get("set-cookie") ?? "").split(";")[0] ?? "";
  const ticket = /^\/#rdd-terminal-claim=([A-Za-z0-9_-]{43})$/.exec(reply.headers.get("location") ?? "")?.[1];
  if (reply.status !== 303 || cookie === "" || ticket === undefined) {
    child.kill("SIGKILL");
    throw new Error(`the launch address did not establish a session: ${String(reply.status)}`);
  }
  return { child, output: () => stdout, errors: () => stderr, done, port, cookie, ticket };
}

export const headersOf = (port: number, cookie: string): string[] => [`Origin: http://127.0.0.1:${String(port)}`, `Cookie: ${cookie}`];

/** Opens the channel as a page would, redeems the single-use ticket and returns the capability. */
export async function claim(started: Launched): Promise<Session> {
  const wire = await openWire(started.port, headersOf(started.port, started.cookie));
  if (wire.status !== 101) throw new Error(`the channel was refused: ${String(wire.status)}`);
  wire.send({ type: "claim", ticket: started.ticket });
  const arrived = await wire.until(() => wire.texts.some((message) => message["type"] === "capability") && wire.texts.some((message) => message["type"] === "terminals"));
  const capability = wire.texts.find((message) => message["type"] === "capability")?.["value"];
  if (!arrived || typeof capability !== "string") throw new Error("no capability arrived");
  return { wire, cookie: started.cookie, capability, port: started.port };
}

/** What came back for request `id`: a text reply of the given type, or a binary frame carrying that id. */
export async function answer(wire: Wire, id: number, ms = 10_000): Promise<{ reply?: Record<string, unknown>; frame?: Frame }> {
  const find = (): { reply?: Record<string, unknown>; frame?: Frame } | undefined => {
    const reply = wire.texts.find((message) => message["id"] === id && typeof message["type"] === "string" && /^(?:doc|settings)-/.test(message["type"] as string));
    if (reply !== undefined) return { reply };
    for (const data of wire.binary) {
      const frame = decode(data);
      if (frame !== undefined && frame.header["id"] === id) return { frame };
    }
    return undefined;
  };
  await wire.until(() => find() !== undefined, ms);
  return find() ?? {};
}

/** Runs the document checks of the installed Studio, inside the loopback-only block. Each check says what it saw. */
export async function checkInstalledDocuments(input: StudioChecksInput): Promise<StudioCheck[]> {
  const checks: StudioCheck[] = [];
  const check = (id: string, passed: boolean, detail: string): void => void checks.push({ id, passed, detail });
  const blocked = input.block?.effective === true;
  check("documents-network-block", blocked, blocked ? "these checks ran inside the block: every non-loopback connection blocked, loopback permitted (positive control passed)" : `no effective block: ${input.block?.reason ?? "none was given"}`);
  const node = input.node ?? process.execPath;
  const env: NodeJS.ProcessEnv = { HOME: input.home, PATH: [path.dirname(node), "/usr/bin", "/bin"].join(path.delimiter) };
  const profile = blocked ? LOOPBACK_SANDBOX_PROFILE : undefined;

  const folder = path.join(input.project, "knowledge");
  const outside = path.join(input.unrelatedDirectory, "outside-the-project.md");
  const initial = "# Installed check\n\nOne line.\n\n[other](other.md) and [missing](missing.md)\n";
  const edited = "# Installed check\n\nOne line, edited.\n\n[other](other.md) and [missing](missing.md)\n";
  const external = "# Installed check\n\nWritten by another program.\n";
  writeFileSync(path.join(folder, "doc.md"), initial);
  writeFileSync(path.join(folder, "other.md"), "# Other\n");
  writeFileSync(path.join(folder, ".env"), "TOKEN=installed-check-secret\n");
  writeFileSync(outside, "outside\n");
  symlinkSync(outside, path.join(folder, "link.md"));
  chmodSync(path.join(folder, "doc.md"), 0o640);

  let started: Launched | undefined;
  let session: Session | undefined;
  try {
    started = await launch(input, env, profile);
    const run = started;
    const first = await claim(run);
    session = first;
    const wire = first.wire;
    const before = digests(input.project);
    let next = 1;

    // 1. open: the exact bytes and their version
    const openId = next++;
    wire.send({ type: "doc-open", id: openId, path: "knowledge/doc.md" });
    const opened = await answer(wire, openId);
    const bytes = readFileSync(path.join(folder, "doc.md"));
    check("documents-open", opened.frame?.kind === FRAME.content && opened.frame.body.equals(bytes) && opened.frame.header["version"] === sha256(bytes) && opened.frame.header["editable"] === true, `a content frame carrying the file's exact bytes (${String(bytes.length)}), their SHA-256 as the version, editable`);
    const baseVersion = String(opened.frame?.header["version"] ?? "");

    // 2. save with the loaded version: the file is replaced, its mode kept, no temporary left
    const saveId = next++;
    wire.sendBinary(saveFrame(saveId, "knowledge/doc.md", baseVersion, edited));
    const saved = await answer(wire, saveId);
    const leftovers = (): string[] => readdirSync(folder).filter((name) => /^\.rdd-save-[0-9a-f]{16}\.tmp$/.test(name));
    check("documents-save", saved.reply?.["type"] === "doc-saved" && readFileSync(path.join(folder, "doc.md"), "utf8") === edited && saved.reply["version"] === sha256(Buffer.from(edited)), `doc-saved, the disk holds the edited text, the version is its SHA-256`);
    check("documents-save-keeps-the-mode-and-leaves-no-temporary", (statSync(path.join(folder, "doc.md")).mode & 0o7777) === 0o640 && leftovers().length === 0, `mode ${(statSync(path.join(folder, "doc.md")).mode & 0o7777).toString(8)} kept (0640 set before), temporary files left: ${String(leftovers().length)}`);

    // 3. another program writes; a save from the stale version is a conflict and writes nothing (SC-005, step 1, installed)
    writeFileSync(path.join(folder, "doc.md"), external);
    const staleId = next++;
    wire.sendBinary(saveFrame(staleId, "knowledge/doc.md", sha256(Buffer.from(edited)), "stale overwrite\n"));
    const stale = await answer(wire, staleId);
    check("documents-conflict-never-overwrites", stale.frame?.kind === FRAME.conflict && readFileSync(path.join(folder, "doc.md"), "utf8") === external, "a conflict frame, and the disk still holds the other program's text");

    // 4. a save is refused for a document that is not editable by rule: the protected name is refused and its content never travels
    const secretId = next++;
    wire.send({ type: "doc-open", id: secretId, path: "knowledge/.env" });
    const secret = await answer(wire, secretId);
    const seen = [...wire.texts.map((message) => JSON.stringify(message)), ...wire.binary.map((data) => data.toString("latin1"))].join("\n");
    check("documents-protected-name-refused", secret.reply?.["type"] === "doc-refused" && !seen.includes("installed-check-secret"), "doc-refused, and the file's content appears in nothing the server sent");
    const linkId = next++;
    wire.send({ type: "doc-open", id: linkId, path: "knowledge/link.md" });
    const linked = await answer(wire, linkId);
    check("documents-symbolic-link-refused", linked.reply?.["type"] === "doc-refused" && !JSON.stringify(linked).includes("outside") && readFileSync(outside, "utf8") === "outside\n", "doc-refused for a link to a file outside the project, which is unchanged and was not shown");

    // 5. the link check
    const checkId = next++;
    wire.send({ type: "doc-links", id: checkId, from: "knowledge/doc.md", targets: ["knowledge/other.md", "knowledge/missing.md"] });
    const links = await answer(wire, checkId);
    const outcomes = links.reply?.["outcomes"];
    const states = Array.isArray(outcomes) ? outcomes.map((outcome) => (outcome as Record<string, unknown>)["state"]) : [];
    check("documents-link-check", links.reply?.["type"] === "doc-link-outcomes" && states[0] === "opens" && states[1] === "not-found", `the existing document opens and the missing one is not found (${states.join(", ")})`);

    // 6. the theme is remembered in the settings file, in two-space JSON with a final line feed
    const themeId = next++;
    wire.send({ type: "settings-theme", id: themeId, theme: "dark" });
    const theme = await answer(wire, themeId);
    const settingsFile = path.join(input.project, ".rdd", "local.json");
    const settingsText = existsSync(settingsFile) ? readFileSync(settingsFile, "utf8") : "";
    let settingsOk = false;
    try {
      const parsed = JSON.parse(settingsText) as { studio?: { theme?: string } };
      settingsOk = parsed.studio?.theme === "dark" && settingsText === `${JSON.stringify(parsed, null, 2)}\n`;
    } catch {
      settingsOk = false;
    }
    check("documents-theme-remembered", theme.reply?.["type"] === "settings-result" && theme.reply["remembered"] === true && settingsOk, "remembered, and .rdd/local.json holds the theme in two-space JSON with a final line feed");

    // 7. a connection that holds only the session cookie cannot use documents
    const cookieOnly = await openWire(run.port, headersOf(run.port, run.cookie));
    cookieOnly.send({ type: "doc-open", id: 1, path: "knowledge/other.md" });
    await cookieOnly.until(() => cookieOnly.closed || cookieOnly.texts.some((message) => message["id"] === 1) || cookieOnly.binary.length > 0, 5_000);
    check("documents-need-the-capability", cookieOnly.binary.length === 0 && !cookieOnly.texts.some((message) => message["type"] === "doc-version" || message["type"] === "doc-saved"), `a session cookie alone received no document content (${cookieOnly.closed ? "the connection was closed" : "refused"})`);
    cookieOnly.destroy();

    // 8. the project changed in exactly the expected places, nothing was printed, and no address other than loopback was named
    const after = digests(input.project);
    const changed = [...new Set([...before.keys(), ...after.keys()])].filter((name) => before.get(name) !== after.get(name)).sort();
    check("documents-project-changed-only-where-expected", JSON.stringify(changed) === JSON.stringify([".rdd/local.json", "knowledge/doc.md"]), `changed: ${changed.join(", ")} (expected: the settings file, created, and doc.md, replaced by the other program's text after the saved edit)`);
    const printed = run.output().split("Press Ctrl-C to stop Studio.")[1] ?? "";
    check("documents-nothing-printed", run.errors() === "" && printed.trim() === "", "nothing was written to standard output after the start text, and nothing to standard error");

    // 9. SC-005, installed: Studio is stopped; the unsaved edit stays with the page (nothing is saved by Studio), and the old capability is refused by the next Studio
    run.child.kill("SIGTERM");
    const outcome = await run.done;
    const noTemporary = leftovers().length === 0;
    check("documents-stop-is-clean", outcome.code === 0 && noTemporary && readFileSync(path.join(folder, "doc.md"), "utf8") === external, `exit ${String(outcome.code)}, no temporary file left, the document holds the other program's text`);
    const second = await launch(input, env, profile);
    started = second;
    const old = await openWire(second.port, headersOf(second.port, second.cookie));
    old.send({ type: "auth", capability: first.capability });
    old.send({ type: "doc-open", id: 1, path: "knowledge/doc.md" });
    old.sendBinary(saveFrame(2, "knowledge/doc.md", sha256(Buffer.from(external)), "overwrite by a lost capability\n"));
    await old.until(() => old.closed, 5_000);
    check("documents-lost-capability-refused", old.binary.length === 0 && !old.texts.some((message) => message["type"] === "doc-saved" || message["type"] === "doc-version") && readFileSync(path.join(folder, "doc.md"), "utf8") === external, "the previous Studio's capability read nothing and wrote nothing at the next Studio");
    old.destroy();
  } catch (error) {
    check("documents-run", false, `the document checks could not complete: ${error instanceof Error ? error.message : String(error)}`);
  } finally {
    session?.wire.destroy();
    if (started !== undefined && started.child.exitCode === null) {
      started.child.kill("SIGTERM");
      await Promise.race([started.done, sleep(5_000)]);
      if (started.child.exitCode === null) started.child.kill("SIGKILL");
    }
  }
  return checks;
}
