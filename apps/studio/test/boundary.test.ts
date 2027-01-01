import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

// Story v2/002: the boundaries of Studio enforced by tests (plan §4.10). A guard reads the sources, never the behavior.

const packageRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

interface Source {
  file: string;
  name: string;
  code: string;
}

function sourcesIn(directory: string): Source[] {
  const dir = path.join(packageRoot, directory);
  try {
    return readdirSync(dir, { recursive: true, withFileTypes: true })
      .filter((entry) => entry.isFile() && /\.tsx?$/.test(entry.name))
      .map((entry) => {
        const file = path.join(entry.parentPath, entry.name);
        const raw = readFileSync(file, "utf8");
        const code = raw.replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "").replace(/\s\/\/.*$/gm, "");
        return { file: path.relative(packageRoot, file), name: entry.name, code };
      });
  } catch {
    return [];
  }
}

const server = (): Source[] => sourcesIn(path.join("src", "server"));
const importsOf = (code: string): string[] => [...code.matchAll(/(?:from|import\(|require\()\s*["']([^"']+)["']/g)].map((m) => m[1] ?? "");

const GIT_RUNNER = path.join("workingTree", "git.ts");
/** Story v3/006, exception E-1: the one module that listens on a Unix socket and writes into the private folder it made, outside the project. */
const REPORT_SOCKET = path.join("reporting", "socket.ts");
/** Story v2.1/011, the same exception (AGENTS.md section 6, decision D-4): the modules of image attachments that write into the private tree in the temporary directory. */
const ATTACH_TREE = path.join("attachments", "tree.ts");
const ATTACH_OWNERSHIP = path.join("attachments", "ownership.ts");
/** Story v2.2/004 (plan §3): Linux's lock, taken by the system's `flock` program on a descriptor Studio opened; the one module that runs a process for it. */
const FLOCK = "flock.ts";
/** Story v2.2/004 (FR-013): the text of the one-line Node.js program that sends a report on Linux. It runs in its own process, never in Studio's. */
const SENDER_LITERAL = /const LINUX_SENDER = '[^\n]*';/;
/** Story v2.2/004 (plan §3, L-4): whose connection a request came over, read from the kernel's two connection tables. */
const PEER = "peer.ts";
/** Story v2.2/005 (plan PD-3, decision D-2): the re-entry channel, a second user-private Unix socket, in its own folder in the temporary directory. */
const REENTRY = path.join("launcher", "reentry.ts");
/** Story v3.1/007 (plan 4.2) and v3.2/002 (plan 5.1); AGENTS.md section 6, the per-user theme and presentation settings: the one module that reads and writes the user's two words (its guard is theme-guards.test.ts). */
const USER_SETTINGS = path.join("settings", "word-file.ts");
/** Story v2.2/005 (plan PD-6): where the per-user launcher records and log are; the one server module that reads the two XDG variables. */
const LOCATIONS = path.join("launcher", "locations.ts");
/** Story v2.2/005 (plan PD-14, PD-6 to PD-9, PD-16): the one launcher module that runs programs, and the ones that write: the record, the fixed folder and the native items. */
const TOOLS = path.join("launcher", "tools.ts");
const LAUNCHER_WRITERS = ["record.ts", "folder.ts", "native-macos.ts", "native-linux.ts", "service.ts", "recovery.ts"].map((name) => path.join("launcher", name));

describe("Studio server boundary (guard)", () => {
  it("finds the server sources", () => {
    expect(server().map((s) => s.name)).toEqual(expect.arrayContaining(["claim.ts", "run.ts", "server.ts", "registry.ts"]));
  });

  it("runs a process only in the opener (one fixed executable, no shell, no environment option, no standard stream) and, for terminals, in processes.ts and pty.ts alone (Story v2/004)", () => {
    for (const { file, code, name } of server()) {
      const processModules = importsOf(code).filter((module) => /^(node:)?(child_process|cluster|worker_threads)$/.test(module));
      if (file.endsWith(TOOLS)) continue;
      // Story v2/004: the terminal modules are held to their own, narrower guards below (`/bin/ps` in processes.ts, the one `spawn` in pty.ts).
      // Story v2/011 (AGENTS.md section 6, amended 2026-12-14): Working Tree Review's one Git runner is held to its own, narrower guards below.
      if (name === "opener.ts" || name === FLOCK || file.includes(`${path.sep}terminal${path.sep}`) || file.endsWith(GIT_RUNNER)) continue;
      expect(processModules, file).toEqual([]);
      expect(code, file).not.toMatch(/\b(spawn|spawnSync|exec|execSync|execFile|execFileSync|fork)\s*\(/);
    }
    const opener = server().find(({ name }) => name === "opener.ts");
    expect(opener).toBeDefined();
    const code = opener?.code ?? "";
    expect([...code.matchAll(/\bspawn\(/g)]).toHaveLength(1);
    expect(code).not.toMatch(/\b(spawnSync|exec|execSync|execFile|execFileSync|fork)\s*\(/);
    expect([...code.matchAll(/"\/usr\/bin\/open"/g)]).toHaveLength(1);
    expect(code).toMatch(/const SYSTEM_OPENER = "\/usr\/bin\/open";/);
    // Story v2.2/004: on Linux the one fixed executable is xdg-open; the program is chosen by the platform alone, never by input.
    expect([...code.matchAll(/"\/usr\/bin\/xdg-open"/g)]).toHaveLength(1);
    expect(code).toMatch(/const LINUX_OPENER = "\/usr\/bin\/xdg-open";/);
    expect(code).toMatch(/options\.executable \?\? \(platform === "linux" \? LINUX_OPENER : SYSTEM_OPENER\)/);
    expect(code).toMatch(/spawn\(executable, \[launchAddress\], \{ stdio: "ignore", shell: false \}\)/);
    expect(code).not.toMatch(/shell:\s*true|\benv\s*:/);
  });

  it("asks the system about a terminal's activity only in terminal/activity/foreground.ts: `ps` and `stty` by their literal paths, no shell, a limit, and no signal (Story v3.1.1/003)", () => {
    const code = server().find(({ file }) => file.endsWith(path.join("activity", "foreground.ts")))?.code ?? "";
    expect(importsOf(code).sort()).toEqual(["../processes.js", "node:child_process"]);
    expect([...code.matchAll(/"(\/(?:bin|usr)\/[^"]+)"/g)].map((match) => match[1])).toEqual(["/bin/ps", "/bin/stty"]);
    expect([...code.matchAll(/\bexecFile\(/g)]).toHaveLength(1);
    expect(code).toContain('execFile(program, [...args], { timeout: timeoutMs, maxBuffer, encoding: "utf8" }');
    expect(code).not.toMatch(/\b(spawn|spawnSync|execSync|execFileSync|fork)\s*\(|(^|[^.\w])exec\(|\bkill\b|shell\s*:|process\s*\.\s*(env|kill)/);
    // the columns name numbers, states and the device alone: no name, argument or environment of any program (NFR-4)
    expect([...code.matchAll(/"(tty=,[^"]*)"/g)].map((match) => match[1])).toEqual(["tty=,pid=,pgid=,tpgid=,sid=,stat=", "tty=,pid=,pgid=,tpgid=,stat="]);
    const feature = server().filter(({ file }) => file.includes(`${path.sep}activity${path.sep}`));
    expect(feature.map(({ name }) => name).sort()).toEqual(["foreground.ts", "reports.ts", "state.ts", "watcher.ts"]);
    for (const { file, code: whole } of feature) {
      // AC-022: nothing of it names a program or an agent, and nothing of it logs or stores
      expect(whole, file).not.toMatch(/\b(claude|codex|gemini|cursor|aider|copilot|opencode|vim|less|ssh|npm)\b/i);
      expect(whole, file).not.toMatch(/\bconsole\b|process\s*\.\s*(stdout|stderr)|node:fs/);
    }
  });

  it("runs the lock program only in flock.ts: one fixed executable, a fixed argument list, no shell, an empty environment, a limit (Story v2.2/004)", () => {
    const code = server().find(({ name }) => name === FLOCK)?.code ?? "";
    expect(importsOf(code).sort()).toEqual(["node:child_process", "node:fs"]);
    expect([...code.matchAll(/\bspawnSync\(/g)]).toHaveLength(1);
    expect(code).not.toMatch(/\b(spawn|exec|execSync|execFile|execFileSync|fork)\s*\(/);
    expect(code).toMatch(/export const FLOCK = "\/usr\/bin\/flock";/);
    expect(code).toMatch(/options\.executable \?\? FLOCK, \[kind === "exclusive" \? "-x" : "-s", "-n", "-E", String\(CONFLICT\), "3"\]/);
    expect(code).toMatch(/stdio: \["ignore", "ignore", "ignore", descriptor\]/);
    expect(code).toMatch(/env: \{\}/);
    expect(code).toMatch(/shell: false/);
    expect(code).toMatch(/timeout: options\.timeoutMs \?\? LIMIT_MS/);
    // Only the lock module and the ownership proof (and the claim) use it.
    expect(server().filter(({ code: other }) => /\bfrom "\.\.?\/flock\.js"/.test(other)).map(({ name }) => name).sort()).toEqual(["claim.ts", "ownership.ts"]);
  });

  it("reads the kernel's two connection tables only in peer.ts, and nothing else (Story v2.2/004, L-4)", () => {
    const code = server().find(({ name }) => name === PEER)?.code ?? "";
    expect(importsOf(code).sort()).toEqual(["node:fs", "node:http"]);
    expect([...code.matchAll(/readFileSync\(([^)]*)\)/g)].map((match) => match[1])).toEqual(['table, "utf8"']);
    expect(code).toMatch(/const TABLES: readonly string\[\] = \["\/proc\/net\/tcp", "\/proc\/net\/tcp6"\];/);
    expect(code).not.toMatch(/\b(writeFile|writeFileSync|open|openSync|readdir|spawn|exec)\b\s*\(/);
    expect(server().filter(({ code: other }) => /\/proc\/net\//.test(other)).map(({ name }) => name)).toEqual([PEER]);
  });

  it("keeps the Linux report sender to one line that connects to the address it is given, with the 2 s limit, and does nothing else (Story v2.2/004, FR-013)", () => {
    const code = server().find(({ file }) => file.endsWith(REPORT_SOCKET))?.code ?? "";
    expect(SENDER_LITERAL.exec(code)?.[0]).toBe(`const LINUX_SENDER = 'const s=require("net").connect(process.argv[1]);s.setTimeout(2000,()=>s.destroy());process.stdin.pipe(s);s.on("error",()=>process.exit(0));s.on("close",()=>process.exit(0))';`);
    expect([...code.matchAll(/\bLINUX_SENDER\b/g)]).toHaveLength(2); // its declaration and its one use
    expect(code).toMatch(/NODE_OPTIONS= \$\{quoted\(this\.nodeExecutable\)\} -e \$\{quoted\(LINUX_SENDER\)\} \$\{quoted\(this\.address\)\}/);
  });

  it("keeps the page free of service workers, dynamic code, absolute URLs, browser storage and Sandbox, and has it contact only its own instance", () => {
    const page = sourcesIn(path.join("src", "page"));
    // Story v2/005 added the document workspace's modules (`documents/`); Story v2/004 had sixteen files.
    // Story v2/007 added the visual foundation (`world/`): its file names join this list (assertion change register: an added list of names, nothing removed or relaxed).
    // Story v2/011 added `versions.ts`, then the flat documents, the planet's surface and its orientation, and removed `satellite.tsx` with the drawing it held (assertion change register).
    // Story v3/005 (Slice 6) moved the visual foundation into `packages/presentation/src/foundation/`: its 79 names left this list, and the package's foundation guard asserts them
    // with these same per-file checks (assertion change register).
    // Story v3/005 (Slice 10) moved the two-city composition into `packages/presentation/src/world/`: its ten names left this list, and the package's world guard asserts them.
    // Story v3/005 (Slice 12) moved the document layer and the cloud's puff into the package's `./windows`.
    // Story v3/005 (Slice 13) moved the board and the letter into the package's `./commands`; the letter's and its rules' file names stay as Studio's adapters.
    // Story v3/007 (Slice 1): `sessions/SessionsWindow.tsx` and `sessions/words.ts` join the list (added names, nothing removed or relaxed); they read the page's commands model and request nothing.
    // Story v3/009 (Slice 1): `terminal/placement.ts` joins the list (an added name, nothing removed or relaxed); it keeps the page's memory of its terminal clouds for smart placement and reads, sends and stores nothing.
    // Story v2.1/011 (Slice 4): `terminal/attach/{drop,notice,protocol,transfer}.ts` join the list (added names, nothing removed or relaxed); their own guard below holds what they may and may not do.
    // Minor enhancement (Copy file content): `documents/copy-content.ts` joins the list (an added name, nothing removed or relaxed); the clipboard is named in no module outside `documents/`.
    // Story v3.1.1/003 (Slice 3): `terminal/seen.ts` and `terminal/useSeen.ts` join the list (added names, nothing removed or relaxed); they read the page's focus, press and window events and store nothing.
    // Story v3.1.1/003 (Slice 4): `terminal/announce.ts` and `terminal/TerminalAnnouncer.tsx` join the list (added names, nothing removed or relaxed); they read the page's terminal model and draw one live region.
    // Story v3.2/002 (Slice 1): `terminal/emulators.ts` joins the list (an added name, nothing removed or relaxed); it holds the emulators and names no browser object.
    // Story v3.2/002 (Slice 2): `layout/props.ts`, `mode/{SwitchChip.tsx,controller.ts,givesWay.ts,place.ts,words.ts}` and `workbench/{Chips.tsx,WorkbenchLayout.tsx,arrangement.ts,look.ts,words.ts}` join the list (added names, nothing removed or relaxed); only the controller of the mode sends, and nothing is stored.
    // Story v3.2/002 (Slice 3): `layout/kept.ts` and `workbench/{Terminals.tsx,whole.ts}` join the list (added names, nothing removed or relaxed); `kept.ts` holds places in the page's memory and stores nothing.
    // Story v3.2/002 (Slice 4): `documents/memory.ts` and `workbench/{DocumentLine.tsx,Documents.tsx,sides.ts}` join the list (added names, nothing removed or relaxed); they send and store nothing.
    // Story v3.2/002 (Slice 5): `workbench/{Knowledge.tsx,KnowledgeWindow.tsx,icons.tsx}` join the list (added names, nothing removed or relaxed); they draw the package's rows and send and store nothing.
    // Story v3.2/002 (Slice 6): `workbench/window.ts` joins the list (an added name, nothing removed or relaxed): the arithmetic of a long tree.
    // Story v3.2/002 (Slice 7): `commands/entry.ts` (out of `WorldLayout.tsx`, for both presentations) and `workbench/{Composer.tsx,RowMenu.tsx,signs.ts}` join the list (added names, nothing removed or relaxed);
    // what they open is sent by the one controller.
    // Story v3.2/002 (Slice 8): `workbench/{Changes.tsx,views.ts}` join the list (added names, nothing removed or relaxed); the review's rules stay in `workingTree/`.
    // Story v3.2/002 (Slice 9): `launcher/LauncherPanel.tsx` joins the list (an added name, nothing removed or relaxed): the launcher's window, out of `WorldLayout.tsx`, for both presentations.
    // Story v3.2/002 (Slice 11): `workbench/small.ts` joins the list (an added name, nothing removed or relaxed): which part a small window shows.
    expect(page.map(({ name }) => name).sort()).toEqual(["App.tsx", "Changes.tsx", "Chips.tsx", "CommandLayer.tsx", "Compare.tsx", "Composer.tsx", "DocumentLine.tsx", "DocumentWorkspace.tsx", "Documents.tsx", "KiteSearch.tsx", "Knowledge.tsx", "KnowledgeWindow.tsx", "LauncherObject.tsx", "LauncherPanel.tsx", "LauncherWindows.tsx", "LitCity.tsx", "PaperComposer.tsx", "ReviewWindow.tsx", "RowMenu.tsx", "SearchForm.tsx", "SessionsWindow.tsx", "StopControl.tsx", "SwitchChip.tsx", "TerminalAnnouncer.tsx", "TerminalCloud.tsx", "TerminalWindow.tsx", "Terminals.tsx", "ThemePill.tsx", "WorkbenchLayout.tsx", "WorldLayout.tsx", "announce.ts", "arrangement.ts", "browser-address.ts", "capability-store.ts", "components.tsx", "composer.ts", "connection.ts", "controller.ts", "controller.ts", "controller.ts", "controller.ts", "controller.ts", "controller.ts", "controller.ts", "controller.ts", "controller.ts", "copy-content.ts", "diff.ts", "drop.ts", "editor-config.ts", "emulators.ts", "entry.ts", "faces.tsx", "facts.ts", "flow.ts", "gate.ts", "givesWay.ts", "icons.tsx", "icons.tsx", "images.ts", "kept.ts", "keptFocus.ts", "light.ts", "links.ts", "links.ts", "look.ts", "main.tsx", "memory.ts", "navigation.ts", "notice.ts", "observation.ts", "palette.ts", "paths.ts", "place.ts", "place.ts", "placement.ts", "position.ts", "props.ts", "protocol.ts", "protocol.ts", "protocol.ts", "protocol.ts", "protocol.ts", "protocol.ts", "render.ts", "root.ts", "seen.ts", "session.ts", "sides.ts", "signs.ts", "small.ts", "source-editor.tsx", "style-sheets.ts", "tail.ts", "terminals.ts", "transfer.ts", "useLight.ts", "useSeen.ts", "views.ts", "whole.ts", "window.ts", "windows.ts", "words.ts", "words.ts", "words.ts", "words.ts", "words.ts", "words.ts", "words.ts", "words.ts", "xterm-view.tsx"]);
    // Story v2.2/005 (slice 2): `stop/{StopControl.tsx,controller.ts,protocol.ts,words.ts}` join the list (added names, nothing removed or relaxed). Only the controller makes a Stop message.
    expect(page.filter(({ code }) => /\bencodeStop\(/.test(code)).map(({ file }) => file)).toEqual([path.join("src", "page", "stop", "controller.ts")]);
    // Story v2.2/005 (slice 4): `launcher/{LauncherObject.tsx,LauncherWindows.tsx,controller.ts,faces.tsx,protocol.ts,words.ts}` join the list (added names, nothing removed or relaxed). Only the controller makes a launcher message.
    expect(page.filter(({ code }) => /\bencodeLauncher\(/.test(code)).map(({ file }) => file)).toEqual([path.join("src", "page", "launcher", "controller.ts")]);
    for (const { file, code, name } of page) {
      expect(code, file).not.toMatch(/serviceWorker/);
      expect(code, file).not.toMatch(/\beval\s*\(|\bnew\s+Function\b/);
      expect(code, file).not.toMatch(/https?:\/\/|["'`]\/\/[a-z]/i);
      // Story v2/004 (PD-4): the terminal capability is the one thing the page keeps in browser storage, in one module, under one key.
      if (name !== "capability-store.ts") expect(code, file).not.toMatch(/localStorage|sessionStorage|indexedDB|document\.cookie/);
      else expect(code).not.toMatch(/sessionStorage|indexedDB|document\.cookie/);
      expect(code, file).not.toMatch(/dangerouslySetInnerHTML|innerHTML/);
      for (const module of importsOf(code)) expect(module, file).not.toMatch(/sandbox|\.\.\/server|\/server\//i);
    }
    const app = page.find(({ name }) => name === "App.tsx");
    expect([...(app?.code.matchAll(/\bfetch\(\s*([^,)]+)/g) ?? [])].map((match) => match[1])).toEqual(['"/api/project"']);
    expect(app?.code).toMatch(/\$\{globalThis\.location\.host\}\/api\/channel/);
    expect([...(app?.code.matchAll(/new globalThis\.WebSocket\(([^)]*)\)/g) ?? [])].map((match) => match[1])).toEqual(["address"]);
  });

  it("writes into the project only in claim.ts, and outside it only in reporting/socket.ts and attachments/tree.ts (with ownership.ts), inside the folders those modules made (Story v3/006, E-1; Story v2.1/011)", () => {
    const writes = /\b(writeFile|writeFileSync|appendFile|appendFileSync|mkdir|mkdirSync|rm|rmSync|rmdir|rmdirSync|unlink|unlinkSync|rename|renameSync|ftruncate|ftruncateSync|truncate|truncateSync|writeSync|createWriteStream|copyFile|copyFileSync|symlink|symlinkSync|link|linkSync|chmod|chmodSync|utimes|utimesSync)\b/;
    for (const { file, code, name } of server()) {
      // Story v2.2/005: the re-entry channel makes and removes only its own folder and socket (its guard below holds every call).
      if (name === "claim.ts" || file.endsWith(REPORT_SOCKET) || file.endsWith(ATTACH_TREE) || file.endsWith(ATTACH_OWNERSHIP) || file.endsWith(REENTRY) || file.endsWith(USER_SETTINGS) || LAUNCHER_WRITERS.some((writer) => file.endsWith(writer))) continue;
      // The document modules name wire messages (`doc-link-outcomes`) in string literals; they hold no filesystem import (their own guard below), so literals are set aside here.
      // Story v2/011: the working tree's modules say why a file is kept ("link") in string literals; what they import of the filesystem is guarded below.
      // Story v2.2/005: the launcher's connection names its wire messages (`launcher-rename`) in the same way, and imports no filesystem.
      const wire = file.endsWith(path.join("launcher", "connection.ts"));
      if (wire) for (const module of importsOf(code)) expect(module, file).not.toMatch(/^(node:)?fs(\/promises)?$/);
      const scanned = wire || file.includes(`${path.sep}documents${path.sep}`) || file.includes(`${path.sep}workingTree${path.sep}`) ? code.replace(/"[^"\n]*"|'[^'\n]*'|`[^`]*`/g, '""') : code;
      expect(scanned, file).not.toMatch(writes);
    }
  });

  it("in the re-entry channel, makes and removes only its own folder and its own socket, and writes nothing else (Story v2.2/005, PD-3)", () => {
    const code = server().find(({ file }) => file.endsWith(REENTRY))?.code ?? "";
    expect(code).toMatch(/import \{ chmodSync, lstatSync, mkdirSync, realpathSync, rmdirSync, unlinkSync \} from "node:fs";/);
    const calls = (name: string): string[] => [...code.matchAll(new RegExp(`\\b${name}\\(([^()]*(?:\\([^()]*\\))?[^()]*)\\)`, "g"))].map((match) => match[1] ?? "");
    expect(calls("mkdirSync")).toEqual(["this.folder, { mode: 0o700 }"]);
    expect(calls("unlinkSync")).toEqual(["this.address", "this.address"]);
    expect(calls("rmdirSync")).toEqual(["this.folder"]);
    expect(calls("chmodSync")).toEqual(["this.address, 0o600"]);
    expect(code).toContain("path.join(directory, `rdd-e-${String(uid)}`)");
    expect(code).not.toMatch(/\bconsole\b|process\s*\.\s*(stdout|stderr)/);
  });

  it("runs the launcher's programs only in launcher/tools.ts: a closed table of fixed system programs, no shell, a time limit, an empty environment but for the file manager, ended with the instance (Story v2.2/005, PD-14)", () => {
    const code = server().find(({ file }) => file.endsWith(TOOLS))?.code ?? "";
    expect([...code.matchAll(/"(\/usr\/[^"]+)"/g)].map((match) => match[1])).toEqual(["/usr/bin/sips", "/usr/bin/iconutil", "/usr/bin/open", "/usr/bin/xdg-open"]);
    expect([...code.matchAll(/\bexecFile\(/g)]).toHaveLength(1);
    expect(code).toContain('const options = { timeout: TOOL_MS, shell: false, ...(tool === "reveal" ? {} : { env: {} }) } as const;');
    expect(code).not.toMatch(/\bspawn\b|\bexec\(|execSync|shell\s*:\s*true|process\s*\./);
    expect(code).toContain('for (const child of this.#running) child.kill("SIGKILL");');
    const service = server().find(({ file }) => file.endsWith(path.join("launcher", "service.ts")))?.code ?? "";
    expect(service).toContain("this.#tools.dispose();");
  });

  it("names the launcher's one folder only in launcher/folder.ts, and writes the launcher only there and the record only in its own folder; no launcher module writes the project (Story v2.2/005, PD-16, FR-025)", () => {
    for (const { file, code } of server()) {
      if (!file.includes(`${path.sep}launcher${path.sep}`)) continue;
      expect(/["'`]Applications["'`]|["'`]applications["'`]/.test(code), file).toBe(file.endsWith(path.join("launcher", "folder.ts")));
      if (LAUNCHER_WRITERS.some((writer) => file.endsWith(writer))) expect(code, file).not.toMatch(/\b(writeFileSync|mkdirSync|rmSync|unlinkSync|renameSync|linkSync|rmdirSync)\([^;]*\broot\b/);
    }
    const calls = (name: string, call: string): string[] => [...(server().find(({ file }) => file.endsWith(path.join("launcher", name)))?.code ?? "").matchAll(new RegExp(`\\b${call}\\(([^;]*)\\);`, "g"))].map((match) => match[1] ?? "");
    expect(calls("folder.ts", "mkdirSync")).toEqual(["folder"]);
    expect(calls("folder.ts", "rmdirSync")).toEqual(["folder"]);
    // Story v2.2/005, slice 6 (PD-9): the service removes only what it staged, renames only its own item (for a change of letter case) and its kept-aside copy back; recovery likewise.
    expect(calls("service.ts", "rmSync").every((call) => call.startsWith("staged, ") || call.startsWith("path.join(this.folder, stagedName("))).toBe(true);
    expect(calls("service.ts", "renameSync")).toEqual(["item, destination", "aside, item"]);
    expect(calls("recovery.ts", "renameSync")).toEqual(["aside, item"]);
    expect(calls("recovery.ts", "rmSync")).toEqual(["path.join(folder, stagedName(record.id, suffix)), { recursive: true, force: true }"]);
    for (const name of ["service.ts", "recovery.ts"]) expect(server().find(({ file }) => file.endsWith(path.join("launcher", name)))?.code, name).not.toMatch(/\b(writeFileSync|mkdirSync|linkSync|unlinkSync)\b/);
  });

  it("makes one private folder in reporting/socket.ts and writes, changes and removes only there (Story v3/006, E-1)", () => {
    const code = server().find(({ file }) => file.endsWith(REPORT_SOCKET))?.code ?? "";
    expect(code).toMatch(/import \{ chmodSync, mkdtempSync, rmSync, writeFileSync \} from "node:fs";/);
    const calls = (name: string): string[] => [...code.matchAll(new RegExp(`(?<!function )\\b${name}\\(([^;]*)\\);`, "g"))].map((match) => match[1] ?? "");
    expect(calls("mkdtempSync")).toEqual(['path.join(options.directory ?? os.tmpdir(), "rdd-studio-")']);
    expect(calls("writeFileSync")).toEqual(['file, `${key}\\n`, { flag: "wx", mode: 0o600 }']);
    expect(code).toContain("const file = path.join(this.folder, ");
    expect(calls("chmodSync")).toEqual(["address, 0o600"]);
    expect(code).toContain('const address = path.join(folder, "s");');
    expect(calls("rmSync")).toEqual(["target, { recursive: true, force: true }"]);
    expect(calls("remove").sort()).toEqual(["file", "folder", "this.folder"]);
  });

  it("logs nothing in reporting/, which is given no path of the project (Story v3/006, NFR-6)", () => {
    const reporting = server().filter(({ file }) => file.includes(`${path.sep}reporting${path.sep}`));
    expect(reporting.map(({ name }) => name).sort()).toEqual(["index.ts", "socket.ts", "tracker.ts"]);
    for (const { file: name, code: whole } of reporting) {
      // Story v2.2/004: the one-line program that the Linux command runs is text handed to another process; it is pinned by its own guard below and is not Studio's code.
      const file = name;
      // It also reads exactly two facts of the running process, in the socket module alone: the platform (which sender the command uses) and the Node.js executable.
      const code = whole.replace(SENDER_LITERAL, "").replace("options.platform ?? process.platform", "").replace("options.nodeExecutable ?? process.execPath", "");
      if (file.endsWith(REPORT_SOCKET)) expect([...whole.matchAll(/process\.(platform|execPath)\b/g)].map((match) => match[1])).toEqual(["platform", "execPath"]);
      expect(code, file).not.toMatch(/\bconsole\b|process\s*\.|\breport\(\{|\broot\b/);
      expect(code, file).not.toMatch(/\b(claude|codex|gemini|cursor|aider|copilot|opencode)\b/i);
    }
  });

  it("reads no project file: the only reads are the claim's descriptor and Studio's own built page, whose directory comes from the module's own location", () => {
    const reads = /\b(readFile|readFileSync|readdir|readdirSync|opendir|opendirSync|createReadStream|readlink|readlinkSync)\b/;
    for (const { file, code, name } of server()) {
      if (name === "assets.ts") continue;
      // Story v2.1/011: the attachment tree lists only its own folders in the temporary directory; what it reads is pinned by its own guard below.
      if (file.endsWith(ATTACH_TREE)) continue;
      // Story v2.2/004: peer.ts reads the kernel's two connection tables (pinned by its own guard); nothing of the project.
      if (name === PEER) continue;
      // Story v3.1/007, v3.2/002: the theme and the presentation are files of the user's, outside every project.
      if (file.endsWith(USER_SETTINGS)) continue;
      expect(code, file).not.toMatch(reads);
    }
    const assets = server().find(({ name }) => name === "assets.ts");
    expect(assets?.code).toMatch(/new URL\("\.\.\/page\/", import\.meta\.url\)/);
    // The directory is chosen by the module or by a test; no request, header or query reaches the loader.
    const callers = server().filter(({ code }) => /\bloadAssets\(/.test(code)).map(({ name }) => name);
    expect(callers.sort()).toEqual(["assets.ts", "run.ts"]);
  });

  it("loads ws only inside the function that sets and removes the add-on switches", () => {
    const channel = server().find(({ name }) => name === "channel.ts");
    expect(channel?.code).toMatch(/const \{ WebSocketServer \} = await withoutOptionalAddOns\(\(\) => import\("ws"\)\);/);
    expect(channel?.code).not.toMatch(/from "ws"/);
  });

  it("imports `ws` only as a server, in the channel module alone, and never its client", () => {
    const importers = server().filter(({ code }) => importsOf(code).includes("ws"));
    expect(importers.map(({ name }) => name)).toEqual(["channel.ts"]);
    const channel = importers[0];
    expect(channel?.code).toMatch(/\bWebSocketServer\b/);
    expect(channel?.code).not.toMatch(/\bnew\s+WebSocket\b|createWebSocketStream|\bWebSocket\.|require\(/);
  });

  it("touches the private receiver field of `ws` in exactly one place (channel.ts, raisePayloadLimit), once, and names the pinned version there (Story v2/005, gate PA-1, section 6)", () => {
    const users = server().filter(({ code }) => /_receiver|_maxPayload/.test(code));
    expect(users.map(({ name }) => name)).toEqual(["channel.ts"]);
    // Two mentions, both inside raisePayloadLimit: the shape of the cast and the one read.
    expect(users[0]?.code.match(/\b_receiver\b/g)).toHaveLength(2);
    const raise = /export function raisePayloadLimit[\s\S]*?\n}\n/.exec(users[0]?.code ?? "")?.[0] ?? "";
    expect(raise.match(/\b_receiver\b/g)).toHaveLength(2);
    expect(users[0]?.code.match(/\b_maxPayload\b/g)).toHaveLength(3);
  });

  it("registers exactly the request-entry listeners of plan §4.3.1, and never writes an interim response of its own", () => {
    const host = server().find(({ name }) => name === "server.ts");
    const registered = [...(host?.code.matchAll(/\bserver\.on\("([A-Za-z]+)"/g) ?? [])].map((match) => match[1]);
    expect(registered.sort()).toEqual(["checkContinue", "checkExpectation", "clientError", "connect", "request", "upgrade"]);
    for (const { file, code } of server()) {
      expect(code, file).not.toMatch(/\bwriteContinue\b|\bwriteProcessing\b|\bwriteEarlyHints\b/);
    }
    expect(host?.code).toMatch(/insecureHTTPParser: false/);
    expect(host?.code).toMatch(/joinDuplicateHeaders: false/);
  });

  it("listens only on the loopback literal, with no host taken from input, and names no wildcard address; besides that, only on one Unix socket path in reporting/socket.ts (Story v3/006, E-1)", () => {
    for (const { file, code } of server()) {
      expect(code, file).not.toMatch(/0\.0\.0\.0|["'`]::["'`]|\[::\]/);
      if (file.endsWith(REPORT_SOCKET)) {
        // The path of the private folder, and no port, host or network address
        expect([...code.matchAll(/\.listen\(([^;]*)\);/g)].map((match) => match[1])).toEqual(["address, resolve"]);
        expect(code).not.toMatch(/\bhost\b|\bport\b|LOOPBACK|127\.|localhost/i);
        continue;
      }
      if (file.endsWith(REENTRY)) {
        // Story v2.2/005: the path of the private folder, and no port, host or network address
        expect([...code.matchAll(/\.listen\(([^;]*)\);/g)].map((match) => match[1])).toEqual(["this.address, resolve"]);
        expect(code).not.toMatch(/\bhost\b|\bport\b|LOOPBACK|127\.|localhost/i);
        continue;
      }
      for (const call of code.matchAll(/\.listen\(\s*([^)]*)\)/g)) {
        expect(call[1] ?? "", file).toMatch(/host\s*:\s*LOOPBACK_HOST/);
      }
    }
    const withListen = server().filter(({ code }) => /\.listen\(/.test(code));
    expect(withListen.map(({ name }) => name).sort()).toEqual(["reentry.ts", "server.ts", "socket.ts"]);
    const host = server().find(({ name }) => name === "server.ts");
    expect(host?.code).toMatch(/export const LOOPBACK_HOST = "127\.0\.0\.1"/);
  });

  it("makes no outbound connection: no client request, socket or resolver API", () => {
    for (const { file, code } of server()) {
      expect(code, file).not.toMatch(/\b(http|https)\s*\.\s*(request|get)\b|\bfetch\s*\(|\bnet\s*\.\s*(connect|createConnection)\b|\bconnect\s*\(\s*\{|\bnew\s+(Socket|WebSocket)\b/);
      // Story v3/006 (E-1): the report socket takes the server of `node:net`, and its types, and nothing that could connect. Story v2.2/005: so does the re-entry channel.
      if (file.endsWith(REPORT_SOCKET) || file.endsWith(REENTRY)) {
        expect([...code.matchAll(/import ([^;]*) from "node:net";/g)].map((match) => match[1])).toEqual(["{ createServer }", "type { Server, Socket }"]);
        for (const module of importsOf(code)) expect(module, file).not.toMatch(/^(node:)?(dns|dgram|tls|https?|http2)$/);
        continue;
      }
      for (const module of importsOf(code)) expect(module, file).not.toMatch(/^(node:)?(dns|dgram|tls|https|http2|net)$/);
    }
  });

  it("reads no environment variable except, in one module, the two switches that keep ws from loading native add-ons, and names neither the project layout nor the manifest (the path comes from Core)", () => {
    for (const { file, code, name } of server()) {
      if (name === "ws-add-ons.ts") {
        expect(code.match(/process\s*\.\s*env\[[^\]]+\]/g)?.length).toBeGreaterThan(0);
        expect(code).toMatch(/const SWITCHES = \["WS_NO_BUFFER_UTIL", "WS_NO_UTF_8_VALIDATE"\] as const;/);
        expect(code.replace(/process\s*\.\s*env\[name\]/g, "").match(/process\s*\.\s*env/g)).toBeNull();
      } else if (file.endsWith(path.join("terminal", "shell.ts"))) {
        // Story v2/004 (PD-7): the one terminal module that reads the environment (the process's own, to give it to the shell).
        expect(code.match(/process\s*\.\s*env/g)).toHaveLength(1);
        expect(code).toMatch(/environment: \(\) => process\.env,/);
      } else if (name === "opener.ts") {
        // Story v2.2/004 (FR-003): the one place that looks for a graphical session on Linux: exactly `DISPLAY` and `WAYLAND_DISPLAY`, in an environment the caller may supply.
        expect(code.match(/process\s*\.\s*env/g)).toHaveLength(1);
        expect(code).toMatch(/options\.environment \?\? process\.env/);
        expect([...code.matchAll(/environment\["(\w+)"\]/g)].map((match) => match[1])).toEqual(["DISPLAY", "WAYLAND_DISPLAY"]);
      } else if (file.endsWith(LOCATIONS)) {
        // Story v2.2/005 (PD-6, PD-11, PD-13): the two XDG variables of the per-user folders, and what a launcher records or needs of Studio's own environment: its search path and whether there is
        // a graphical session; each in an environment the caller may supply.
        expect(code.match(/process\s*\.\s*env/g)).toHaveLength(2);
        expect(code).toMatch(/facts\.environment \?\? process\.env/);
        expect(code).toMatch(/environment \?\? process\.env/);
        expect([...code.matchAll(/base\("(\w+)"/g)].map((match) => match[1])).toEqual(["XDG_DATA_HOME", "XDG_STATE_HOME"]);
        expect([...code.matchAll(/env\["(\w+)"\]/g)].map((match) => match[1])).toEqual(["XDG_DATA_HOME", "PATH", "DISPLAY", "WAYLAND_DISPLAY"]);
      } else if (file.endsWith(GIT_RUNNER)) {
        // Story v2/011: the environment Git is run with is Studio's own, less every `GIT_*` variable; read in one place.
        expect(code.match(/process\s*\.\s*env/g)).toHaveLength(1);
        expect(code).toMatch(/return this\.host\.environment\?\.\(\) \?\? process\.env;/);
      } else expect(code, file).not.toMatch(/process\s*\.\s*env/);
      expect(code, file).not.toMatch(/["'`]\.rdd["'`/]|manifest\.json|studio\.lock/);
      // Story v2/003 (FR-001, plan §4.7): the one declaration of the observed areas is the single place a layout name may appear.
      // Story v2/009 (plan section 2.3): the records delivery names the observed folder once, in two declarations, for its relevance rule only.
      const checked = name === "areas.ts" ? code.replace(AREA_DECLARATION, "") : name === "records.ts" ? code.replace(RECORDS_DECLARATIONS, "") : code;
      expect(checked, file).not.toMatch(/["'`/](knowledge|fundamental|ongoing|stories|fixes)["'`/]/i);
    }
  });

  const RECORDS_DECLARATIONS = /const KNOWLEDGE = "knowledge";|const ONGOING = "knowledge\/ongoing";/g;
  const AREA_DECLARATION = /export const OBSERVED_AREAS: readonly string\[\] = \["knowledge"\];/;

  it("declares the observed areas in exactly one module, once, and every other module takes them from it (Story v2/003, FR-001)", () => {
    const declaring = server().filter(({ code }) => /\bOBSERVED_AREAS\b\s*:/.test(code));
    expect(declaring.map(({ file }) => file)).toEqual([path.join("src", "server", "observation", "areas.ts")]);
    expect(declaring[0]?.code.match(AREA_DECLARATION)).toHaveLength(1);
    const users = server().filter(({ code, name }) => name !== "areas.ts" && /\bOBSERVED_AREAS\b/.test(code));
    // Story v2/005 (plan §2.2): the document paths take the Knowledge area's name from the same declaration (a second consumer, never a second declaration).
    for (const { file } of users) expect(file, "areas are used only by the observation modules and the document paths").toMatch(/observation[\\/]|documents[\\/]paths\.ts$/);
  });

  it("gives the document modules the archive's answer and no record: they import no records module and name no hub (Story v2/011, plan section 2.7)", () => {
    const documents = server().filter(({ file }) => file.includes(`${path.sep}documents${path.sep}`));
    expect(documents.length).toBeGreaterThan(4);
    for (const { file, code } of documents) {
      expect(importsOf(code).filter((module) => /(records|targets|archive)\.js$/.test(module)), file).toEqual([]);
      expect(code, file).not.toMatch(/readProjectRecords|readVersionStatus/);
    }
  });

  it("has no shipped producer of activity, and keeps activity and the filesystem state apart (Story v2/003, FR-024, FR-025, AC-023)", () => {
    for (const { file, code, name } of server()) {
      if (name === "activity.ts") continue;
      // `begin(` of the registry is called by nothing that ships; `new ActivityRegistry` appears once, in the instance.
      expect(code, file).not.toMatch(/\bactivity\s*\??\.\s*begin\s*\(/);
    }
    const creators = server().filter(({ code }) => /new ActivityRegistry\(/.test(code)).map(({ name }) => name);
    expect(creators).toEqual(["run.ts"]);
    const registry = server().find(({ name }) => name === "activity.ts");
    expect(registry?.code).not.toMatch(/\bimport\b/);
    for (const { file, code } of server()) {
      if (/(model|runtime)\.ts$/.test(file)) expect(code, file).not.toMatch(/\bactivity\b|ActivityRegistry/i);
    }
  });

  it("performs no filesystem access of its own in the observation modules, and calls no validation (Story v2/003, FR-012, FR-023)", () => {
    const observation = server().filter(({ file }) => file.includes(`${path.sep}observation${path.sep}`));
    expect(observation.length).toBeGreaterThan(0);
    for (const { file, code } of observation) {
      for (const module of importsOf(code)) {
        expect(module, `${file} imports ${module}`).not.toMatch(/^(node:)?(fs|fs\/promises|child_process|os|net|http|https|dgram|dns|tls)$/);
        if (module.startsWith("@rdd-toolkit/")) expect(module, file).toBe("@rdd-toolkit/core");
      }
      expect(code, file).not.toMatch(/(?<![.\w])(lstat|stat|fstat|opendir|readdir|open|watch|access|realpath|readFile)\s*\(/);
      expect(code, file).not.toMatch(/\bvalidateProject\b|\breadProjectManifest\b/);
    }
    for (const { file, code } of server()) expect(code, file).not.toMatch(/\bvalidateProject\b/);
  });

  it("reaches Core only through its public entry point, never Sandbox, and no source imports a test", () => {
    for (const { file, code } of [...server(), ...sourcesIn("src")]) {
      for (const module of importsOf(code)) {
        if (module.includes("rdd-toolkit/core") || /core\/(src|dist)/.test(module)) expect(module, `${file} imports ${module}`).toBe("@rdd-toolkit/core");
        expect(module, `${file} imports ${module}`).not.toMatch(/sandbox|\/test\//i);
        expect(module, `${file} reaches into another package by relative path`).not.toMatch(/\.\.\/.*(packages|apps)\//);
      }
    }
  });

  it("uses the record reader in exactly one module: `server/records.ts` (Story v2/009, FR-019; it replaces Story v2/006's AC-029 \"no Studio source references the reader\"), through Core's public entry only", () => {
    const RECORDS_MODULE = path.join("src", "server", "records.ts");
    const users: string[] = [];
    for (const { file, code } of sourcesIn("src")) {
      if (/\breadProjectRecords\b|\bProjectRecords\b/.test(code)) users.push(file);
      for (const module of importsOf(code)) expect(module, `${file} imports ${module}`).not.toMatch(/(^|\/)records(\/|$)/);
      if (file === RECORDS_MODULE) for (const module of importsOf(code)) expect(["@rdd-toolkit/core", "./observation/types.js"], `${file} imports ${module}`).toContain(module);
    }
    expect(users).toEqual([RECORDS_MODULE]);
  });

  it("reads no standard input and writes no standard stream of its own", () => {
    for (const { file, code } of server()) expect(code.replace(SENDER_LITERAL, ""), file).not.toMatch(/process\s*\.\s*(stdin|stdout|stderr)|console\s*\./);
  });

  it("detects, calls and depends on no version control; the version-control NAMES appear only in the one declaration of protected names, which uses them to refuse (Story v2/005, FR-006)", () => {
    for (const { file, code } of server()) {
      if (file.endsWith(path.join("documents", "protected.ts"))) {
        // The names a path is REFUSED for (never read, executed or detected): one array, nothing else in the module touches a version control.
        expect([...code.matchAll(/["'`]\.git["'`]/g)]).toHaveLength(1);
        expect(code).toMatch(/equals: \[".git", ".hg", ".svn", ".bzr"\]/);
        expect(code).not.toMatch(/simple-git|isomorphic-git|child_process|\bspawn\b|\bexec/);
        continue;
      }
      // Story v2/011: the Git runner names the program it runs; no other module does.
      if (!file.endsWith(GIT_RUNNER)) expect(code, file).not.toMatch(/["'`/.]git["'`/]|simple-git|isomorphic-git/);
      for (const module of importsOf(code)) expect(module, file).not.toMatch(/(^|\/)(simple-git|isomorphic-git|nodegit|dugite)(\/|$)/);
    }
  });

  it("declares dependencies on workspace packages, and as third-party runtime code on exactly `ws` and the terminal packages Story v2/004 approved (PD-1, PD-2), each with an exact version", () => {
    const pkg = JSON.parse(readFileSync(path.join(packageRoot, "package.json"), "utf8")) as { dependencies?: Record<string, string> };
    expect(Object.keys(pkg.dependencies ?? {}).filter((name) => !name.startsWith("@rdd-toolkit/"))).toEqual(["@xterm/addon-serialize", "@xterm/addon-unicode11", "@xterm/headless", "node-pty", "ws"]);
    for (const [name, version] of Object.entries(pkg.dependencies ?? {})) if (!name.startsWith("@rdd-toolkit/")) expect(version, name).toMatch(/^\d+\.\d+\.\d+(-[0-9A-Za-z.]+)?$/); // exact; node-pty is a publisher pre-release since Story v2.2/004 (D-2)
    expect(Object.keys(pkg.dependencies ?? {})).not.toContain("@rdd-toolkit/sandbox");
  });
});


// Story v2/004 (plan §4.4): the terminal's boundaries. The terminal is a code-execution surface behind the authenticated channel, so its
// code is held to a small set of places where each dangerous capability may appear.
const terminal = (): Source[] => sourcesIn(path.join("src", "server", "terminal"));

describe("Studio terminal boundary (guard, Story v2/004)", () => {
  it("finds the terminal sources", () => {
    expect(terminal().map((s) => s.name)).toEqual(expect.arrayContaining(["boundary.ts", "facility.ts", "limits.ts", "processes.ts", "pty.ts", "session.ts", "shell.ts"]));
  });

  it("runs /bin/ps and signals processes only in processes.ts (a literal path, no shell), and spawns a session's process only in pty.ts (one spawn)", () => {
    for (const { file, code, name } of terminal()) {
      // Story v3.1.1/003: activity/foreground.ts asks `ps` and `stty` and signals nothing; its own guard is above
      if (file.endsWith(path.join("activity", "foreground.ts"))) continue;
      const mine = name === "processes.ts";
      expect(importsOf(code).filter((module) => /^(node:)?(child_process|cluster|worker_threads)$/.test(module)).length > 0, file).toBe(mine);
      if (!mine) expect(code, file).not.toMatch(/\b(execFile|execFileSync|execSync|exec|spawnSync|fork)\s*\(|process\s*\.\s*kill\b/);
      if (name !== "pty.ts") expect(code, file).not.toMatch(/(^|[^.\w])spawn\s*\(/);
    }
    const processes = terminal().find(({ name }) => name === "processes.ts")?.code ?? "";
    expect([...processes.matchAll(/\bexecFile\(/g)]).toHaveLength(1);
    expect([...processes.matchAll(/\bexecFileSync\(/g)]).toHaveLength(1);
    // Story v2.2/004: the literal is declared once and both runs use the declaration (a test supplies another program to stand for a missing one).
    expect([...processes.matchAll(/"\/bin\/ps"/g)]).toHaveLength(1);
    expect(processes).toMatch(/const PS = "\/bin\/ps";/);
    expect([...processes.matchAll(/\bexecFile(?:Sync)?\(program, /g)]).toHaveLength(2);
    expect(processes).not.toMatch(/shell\s*:|(^|[^.\w])exec\(|execSync|spawn/);
    expect([...processes.matchAll(/process\.kill\(/g)]).toHaveLength(1);
    const pty = terminal().find(({ name }) => name === "pty.ts")?.code ?? "";
    expect([...pty.matchAll(/\bnodePty\.spawn\(/g)]).toHaveLength(1);
    expect(pty).not.toMatch(/process\s*\.\s*kill|execFile|child_process/);
  });

  it("imports node-pty only in pty.ts and the xterm headless family only in session.ts; nothing in terminal/ imports a test, Sandbox or the agents package", () => {
    for (const { file, code, name } of terminal()) {
      const modules = importsOf(code);
      expect(modules.some((module) => module === "node-pty"), file).toBe(name === "pty.ts");
      expect(modules.some((module) => module.startsWith("@xterm/")), file).toBe(name === "session.ts");
      for (const module of modules) expect(module, `${file} imports ${module}`).not.toMatch(/sandbox|@rdd-toolkit\/agents|\/test\/|agent/i);
    }
  });

  it("reads the environment and the account database only in shell.ts, and touches the filesystem only there, read-only (accessSync and statSync)", () => {
    for (const { file, code, name } of terminal()) {
      if (name !== "shell.ts") {
        expect(code, file).not.toMatch(/process\s*\.\s*env|userInfo\s*\(|\bfrom "node:(fs|fs\/promises)"/);
      }
    }
    const shell = terminal().find(({ name }) => name === "shell.ts")?.code ?? "";
    expect(importsOf(shell).filter((module) => /^(node:)?fs/.test(module))).toEqual(["node:fs"]);
    expect(shell).toMatch(/import \{ accessSync, constants, statSync \} from "node:fs";/);
    expect(shell).not.toMatch(/\b(readFile|readFileSync|writeFile|writeFileSync|appendFile|mkdir|mkdirSync|rm|rmSync|unlink|rename|openSync|chmod|createWriteStream|createReadStream)\b/);
  });

  it("never logs or writes terminal content and writes no file: no console, no standard stream, no filesystem write anywhere in terminal/", () => {
    for (const { file, code } of terminal()) {
      expect(code, file).not.toMatch(/\bconsole\s*\./);
      expect(code, file).not.toMatch(/process\s*\.\s*(stdout|stderr|stdin)/);
      expect(code, file).not.toMatch(/\b(writeFile|writeFileSync|appendFile|appendFileSync|mkdir|mkdirSync|rm|rmSync|unlink|unlinkSync|rename|renameSync|createWriteStream|writeSync)\b/);
    }
  });

  it("holds no agent logic: no agent or program name, no allow-list or deny-list of programs (FR-004, AC-005, BR-2, BR-6)", () => {
    for (const { file, code } of terminal()) {
      expect(code, file).not.toMatch(/\b(claude|codex|gemini|cursor|aider|copilot|opencode)\b/i);
      expect(code, file).not.toMatch(/allow-?list|deny-?list|whitelist|blacklist|allowedPrograms|knownPrograms/i);
    }
  });

  it("starts the shell as a login shell with fixed arguments and the instance's root, and no other process is ever started with a command of the user's", () => {
    const session = terminal().find(({ name }) => name === "session.ts")?.code ?? "";
    expect(session).toMatch(/args: \["-l"\]/);
    expect(session).not.toMatch(/args: \[[^\]]*(request|input|data)/);
  });
});


// Story v2/004 (plan §4.4): the page's terminal boundaries.
const pageTerminal = (): Source[] => sourcesIn(path.join("src", "page"));

describe("Studio page terminal boundary (guard, Story v2/004)", () => {
  it("imports xterm.js only in xterm-view.tsx (and its stylesheet only there), and no page module imports a server module or Sandbox", () => {
    for (const { file, code, name } of pageTerminal()) {
      const modules = importsOf(code);
      expect(modules.some((module) => module.startsWith("@xterm/")), file).toBe(name === "xterm-view.tsx");
      for (const module of modules) expect(module, `${file} imports ${module}`).not.toMatch(/sandbox|\/server\//i);
    }
  });

  it("touches web storage, the address fragment and the history only in capability-store.ts, with one key and one fragment name", () => {
    for (const { file, code, name } of pageTerminal()) {
      if (name === "capability-store.ts") continue;
      // Story v2/005 (FR-034): the document workspace's address and history live in `documents/navigation.ts`, the one other module that may touch them (never web storage).
      if (name === "navigation.ts" || name === "browser-address.ts") {
        expect(code, file).not.toMatch(/localStorage|sessionStorage|indexedDB/);
        continue;
      }
      expect(code, file).not.toMatch(/localStorage|location\.hash|replaceState|pushState|history\./);
    }
    const store = pageTerminal().find(({ name }) => name === "capability-store.ts")?.code ?? "";
    expect(store).toContain('export const CAPABILITY_KEY = "rdd-studio-terminal";');
    expect(store).toContain('export const CLAIM_FRAGMENT = "rdd-terminal-claim";');
    expect([...store.matchAll(/getItem\(|setItem\(|removeItem\(/g)].length).toBeGreaterThan(0);
    expect(store).not.toMatch(/\.setItem\([^)]*(ticket|claim)/i);
  });

  it("sends terminal messages only from the controller and the connection, never from the markup; the markup and the emulator adapter never import the channel", () => {
    for (const { file, code, name } of pageTerminal()) {
      if (name === "controller.ts" || name === "connection.ts" || name === "App.tsx") continue;
      // Story v2/011 (FR-033): the document windows' gate and holder pass a controller's document message on; neither writes one (held below), and neither is the terminals'.
      if (name === "gate.ts" || name === "windows.ts") expect(code, file).not.toMatch(/encodeClient\(/);
      else expect(code, file).not.toMatch(/\.send\(|encodeClient\(/);
    }
    const controller = pageTerminal().find(({ file }) => file.endsWith(path.join("terminal", "controller.ts")))?.code ?? "";
    // Everything that reaches a session is input from the emulator's `onData` (the keyboard, a paste, and its answers to terminal queries).
    expect([...controller.matchAll(/type: "input"/g)]).toHaveLength(1);
    expect(controller).toMatch(/port\.onData\(\(data\) => this\.#input\(pane, data\)\)/);
  });

  it("configures the emulator as the plan says: Unicode 11 widths (as the server's), the screen-reader mode, no cursor blink under reduced motion, links only through Studio's handler, one fit-based size source", () => {
    const view = pageTerminal().find(({ name }) => name === "xterm-view.tsx")?.code ?? "";
    expect(view).toContain('term.unicode.activeVersion = "11";');
    expect(view).toContain("screenReaderMode: true");
    expect(view).toContain("cursorBlink: !reduced.matches");
    expect(view).toContain("allowNonHttpProtocols: false");
    expect(view).toMatch(/linkHandler: \{ activate: \(_event, text\) => void openLink\(text, open\)/);
    expect(view).toMatch(/new WebLinksAddon\(\(_event, uri\) => void openLink\(uri, open\)\)/);
    expect(view).toContain("isFocusEscape(event)");
    // The fit, Unicode 11 and web-link addons, and no other (in particular no clipboard addon).
    expect([...view.matchAll(/loadAddon\(/g)]).toHaveLength(3);
    const links = pageTerminal().find(({ file }) => file.endsWith(path.join("terminal", "links.ts")))?.code ?? "";
    expect([...links.matchAll(/"_blank", "noopener,noreferrer"/g)]).toHaveLength(1);
  });

  it("has no chat input, no approve or deny control, no clipboard access, no reading of terminal output for meaning, and no agent or program name", () => {
    // (the terminal modules; the document workspace has its own controls and its own guard below)
    for (const { file, code } of pageTerminal().filter(({ file }) => !file.includes(`${path.sep}documents${path.sep}`))) {
      // Story v2/010 (FR-010, BR-9): the command composer alone holds a text field and choices, in its one module; it is no chat and approves nothing.
      expect(code, file).not.toMatch(/\b(approve|deny|allow)Button|chat/i);
      // Story v2/011 (FR-025): the search sail holds the one other text field and its one checkbox, in its one module; what is typed there goes only to the search, never to a terminal.
      const search = file === path.join("src", "page", "search", "SearchForm.tsx");
      if (search) {
        expect([...code.matchAll(/<input\b/g)], file).toHaveLength(2);
        expect(code, file).not.toMatch(/<textarea|onSubmit|terminal/i);
      } else if (file === path.join("src", "page", "launcher", "LauncherWindows.tsx")) {
        // Story v2.2/005 (FR-003): the launcher's name field, in its one module; what is typed there goes only to the launcher, never to a terminal. Slice 5 (FR-005): beside it, the chooser
        // of the one PNG file of an icon, which takes no text.
        expect([...code.matchAll(/<input\b/g)], file).toHaveLength(2);
        expect([...code.matchAll(/type="file"\s+accept="image\/png"/g)], file).toHaveLength(1);
        expect(code, file).not.toMatch(/<textarea|terminal/i);
      } else if (file !== path.join("src", "page", "commands", "PaperComposer.tsx")) expect(code, file).not.toMatch(/<textarea|<input\b/i);
      expect(code, file).not.toMatch(/clipboard|navigator\.clipboard|ClipboardAddon|registerOscHandler|OSC\s*52/i);
      expect(code, file).not.toMatch(/\b(claude|codex|gemini|aider|copilot|opencode)\b/i);
      expect(code, file).not.toMatch(/onTitleChange|onBell|setTitle/);
    }
  });
});


describe("Studio document boundary (guard, Story v2/005, plan §2.2, NFR-9, FR-040, FR-044)", () => {
  const documents = (): Source[] => sourcesIn(path.join("src", "server", "documents"));

  it("finds the document sources", () => {
    expect(documents().map((s) => s.name).sort()).toEqual(expect.arrayContaining(["connection.ts", "index.ts", "limits.ts", "paths.ts", "protected.ts", "protocol.ts", "service.ts", "text.ts"]));
  });

  it("imports no filesystem, process, network or environment module and uses no working-directory call: every project file fact comes through Core (Shared Core)", () => {
    for (const { file, code } of documents()) {
      for (const module of importsOf(code)) expect(module, `${file} imports ${module}`).not.toMatch(/^(node:)?(fs|fs\/promises|child_process|cluster|worker_threads|net|http|https|dns|dgram|tls|os)$/);
      expect(code, file).not.toMatch(/process\s*\.\s*(env|chdir|cwd|umask|stdout|stderr|stdin)/);
      expect(code, file).not.toMatch(/\bconsole\./);
    }
  });

  it("never reaches the filesystem port's write operations except from the service and the settings module (the document write operations of Core)", () => {
    for (const { file, code } of server()) {
      if (file.endsWith(path.join("documents", "service.ts")) || file.endsWith(path.join("documents", "settings.ts"))) continue;
      expect(code, file).not.toMatch(/\.(replaceIfUnchanged|createIfAbsent)\s*\(/);
    }
  });

  it("imports no Sandbox, test or agent module and no other server module than the terminal protocol's token bucket, the observed areas and its own", () => {
    for (const { file, code } of documents()) {
      for (const module of importsOf(code)) {
        expect(module, `${file} imports ${module}`).not.toMatch(/sandbox|@rdd-toolkit\/agents|\/test\//);
        if (module.startsWith(".")) expect(module, `${file} imports ${module}`).toMatch(/^\.\/|^\.\.\/terminal\/protocol\.js$|^\.\.\/observation\/areas\.js$|^\.\.\/\.\.\/shared\//);
      }
    }
  });
});


describe("Studio page documents boundary (guard, Story v2/005, plan §2.3, E-1, FR-009, FR-034)", () => {
  const documents = (): Source[] => sourcesIn(path.join("src", "page", "documents"));

  it("finds the document modules", () => {
    expect(documents().map((s) => s.name).sort()).toEqual(expect.arrayContaining(["DocumentWorkspace.tsx", "controller.ts", "editor-config.ts", "navigation.ts", "protocol.ts", "session.ts", "source-editor.tsx"]));
    // Story v3/005 (Slice 14): the Preview, its render model, slugs and highlighting are the presentation package's, whose `test/preview/preview.test.tsx` holds them to these rules
    for (const moved of ["Preview.tsx", "highlight.ts", "markdown.ts", "slug.ts"]) expect(documents().map((s) => s.name)).not.toContain(moved);
  });

  it("imports CodeMirror's view only in source-editor.tsx, and no document module imports a server module, Sandbox, the terminal or the channel", () => {
    for (const { file, code, name } of documents()) {
      const modules = importsOf(code);
      expect(modules.some((module) => module === "@codemirror/view"), file).toBe(name === "source-editor.tsx" || name === "editor-config.ts");
      for (const module of modules) expect(module, `${file} imports ${module}`).not.toMatch(/sandbox|\/server\/|\.\.\/terminal|\.\.\/connection|xterm/i);
    }
  });

  it("builds no HTML from text: no `innerHTML`, `outerHTML`, `insertAdjacentHTML`, `document.write`, `dangerouslySetInnerHTML`, `eval` or `Function` constructor, no `id` or `name` attribute from document text, and no image element", () => {
    for (const { file, code } of documents()) {
      expect(code, file).not.toMatch(/innerHTML|outerHTML|insertAdjacentHTML|document\.write|dangerouslySetInnerHTML|\beval\s*\(|new\s+Function/);
      expect(code, file).not.toMatch(/<img\b|<iframe\b|<script\b|<object\b|<embed\b|<video\b|<link\b|<meta\b|<form\b|<style\b|<svg\b/);
      // Story v2/011 (FR-033): the view-mode group's name ends in a React identifier, one per window; it is never made from a document.
      expect(code, file).not.toMatch(/\bid=\{|\bname=\{(?!`doc-mode-\$\{modeGroup\}`\})/);
      if (/\bmodeGroup\b/.test(code)) expect(code, file).toContain("const modeGroup = useId();");
    }
  });

  it("touches no browser storage, cookie or network of its own, and sends document messages only from the controller (through the connection's own send)", () => {
    for (const { file, code, name } of documents()) {
      expect(code, file).not.toMatch(/localStorage|sessionStorage|indexedDB|document\.cookie|\bfetch\s*\(|XMLHttpRequest|WebSocket|navigator\.sendBeacon/);
      // Story v2/011 (FR-033): every window's messages leave through one gate. The gate and the holder that owns it pass on exactly what a controller made: they make no message of their own.
      if (name === "gate.ts" || name === "windows.ts") expect(code, file).not.toMatch(/\bencode[A-Z]\w*\(|JSON\.stringify|type: "doc-|doc-open|doc-save/);
      else if (name !== "controller.ts") expect(code, file).not.toMatch(/\.send\(|\.sendBinary\(/);
    }
  });

  // Story v2.4/005 (GT-1): one render model for Preview, anchors and link checks; image requests made where every document message is made
  it("makes the render model only in render.ts, and image requests only in the controller", () => {
    const page = sourcesIn(path.join("src", "page"));
    expect(page.filter(({ code }) => /\brenderModel\b/.test(code)).map(({ name }) => name)).toEqual(["render.ts"]);
    expect(page.filter(({ code }) => /\bencodeImage\b/.test(code)).map(({ name }) => name).sort()).toEqual(["controller.ts", "protocol.ts"]);
    for (const { file, code, name } of documents()) if (name !== "protocol.ts") expect(code, file).not.toMatch(/type: "doc-image"/);
  });

  it("opens a document only from an address the page holds: no path field, no listing request and no `doc-list`, `doc-search` or `doc-tree` anywhere", () => {
    for (const { file, code } of documents()) {
      expect(code, file).not.toMatch(/doc-list|doc-search|doc-tree|doc-browse|<input[^>]*type="(text|search|file)"/);
    }
  });
});

// ---- Story v2/007 (plan §7.3 VC-01, VC-02, VC-05): the visual foundation's boundaries ---------------------------------------------------------------------------

// Story v3/005 (Slice 6): the foundation is `packages/presentation/src/foundation/`, and the rules that held its files moved with it to the package's foundation guard
// (`packages/presentation/test/foundation/boundary.test.ts`; assertion change register). What stays here holds Studio's page and the Sandbox.
/** What the foundation and the city must not use: files, processes, network, storage, location, timers outside the animator, an HTML string, an inline style. */
const FOUNDATION_FORBIDDEN = /\bfetch\s*\(|\bWebSocket\b|XMLHttpRequest|\blocalStorage\b|\bsessionStorage\b|\bindexedDB\b|document\.cookie|(?:globalThis|window|document)\s*\.\s*location|\blocation\s*\.\s*(?:href|hash|assign|replace|reload)|innerHTML|outerHTML|insertAdjacentHTML|dangerouslySetInnerHTML|document\.write|\beval\s*\(|new\s+Function\b|<style|setAttribute\(\s*["']style|cssText|insertRule/;
/** The Sandbox as production code must never name it: a dependency, a path or an import specifier. */
const namesSandbox = (text: string): boolean => /@rdd-toolkit\/sandbox|apps\/sandbox|["'`][^"'`\n]*\/sandbox(\/|["'`])/i.test(text);

describe("Studio page world boundary (guard, Story v2/007)", () => {
  it("writes no inline style element or markup-text style anywhere in the page's sources (VC-05, FR-022)", () => {
    for (const { file, code, name } of sourcesIn(path.join("src", "page"))) {
      if (name === "style-sheets.ts") continue; // the one adapter that the build's asserted transforms point to (Stories v2/004 and v2/005)
      expect(code, file).not.toMatch(/<style|setAttribute\(\s*["']style|cssText|insertRule/);
    }
  });

  it("is not imported by anything but the page and the Sandbox's one bridge, and no production source, manifest or configuration names the Sandbox (VC-02, FR-004)", () => {
    const root = path.resolve(packageRoot, "..", "..");
    const production: string[] = [];
    const walk = (dir: string): void => {
      for (const entry of readdirSync(dir, { withFileTypes: true })) {
        if (entry.name === "node_modules" || entry.name === "dist" || entry.name.startsWith(".")) continue;
        const full = path.join(dir, entry.name);
        if (entry.isDirectory()) { if (!["test", "tests", "fixtures"].includes(entry.name)) walk(full); } else if (/\.(tsx?|mjs|cjs|json)$/.test(entry.name)) production.push(full);
      }
    };
    for (const dir of ["apps/studio", "apps/cli", ...readdirSync(path.join(root, "packages")).map((name) => `packages/${name}`), ...readdirSync(path.join(root, "tools")).map((name) => `tools/${name}`)]) {
      try { walk(path.join(root, dir)); } catch { /* a workspace that is not there */ }
    }
    for (const file of ["package.json", "tsconfig.base.json", "turbo.json"]) production.push(path.join(root, file));
    expect(production.length).toBeGreaterThan(50);
    for (const file of production) {
      // The distribution's exclusion rule (a segment that is never packed) is the opposite of a dependency and is the one legitimate name.
      if (file.endsWith(path.join("tools", "distribution", "contract", "exclusions.json"))) continue;
      const text = readFileSync(file, "utf8");
      if (/\.json$/.test(file) && !/package\.json$|tsconfig/.test(file)) continue; // data files (inventories, evidence) are not manifests
      expect(namesSandbox(text), path.relative(root, file)).toBe(false);
    }
    // the Sandbox reaches the foundation through its one bridge only
    const sandbox = path.join(root, "apps", "sandbox", "src");
    const bridge = path.join(sandbox, "world.ts");
    // Story v3/005 (Slice 6): the bridge re-exports the presentation package's internal foundation entry (re-pointed; assertion change register)
    expect(readFileSync(bridge, "utf8")).toMatch(/export \* from "@rdd-toolkit\/presentation\/foundation"/);
    const direct: string[] = [];
    const scan = (dir: string): void => {
      for (const entry of readdirSync(dir, { withFileTypes: true })) {
        const full = path.join(dir, entry.name);
        if (entry.isDirectory()) scan(full);
        else if (/\.tsx?$/.test(entry.name) && full !== bridge && importsOf(readFileSync(full, "utf8")).some((module) => /page\/world\/|presentation\/(src\/)?foundation/.test(module))) direct.push(path.relative(root, full));
      }
    };
    scan(sandbox);
    expect(direct).toEqual([]);
  });

  it("applies each rule to a planted sample, so a forbidden construct would be caught (plan PI-3)", () => {
    // Story v3/005 (Slice 6): the samples of the foundation's own rules moved with them to the package's foundation guard.
    for (const sample of ["fetch('/x')", "new WebSocket(a)", "localStorage.x", "el.innerHTML = a", "<style>{css}</style>", "el.setAttribute('style', a)", "sheet.insertRule(a)", "location.hash", "globalThis.location"]) expect(FOUNDATION_FORBIDDEN.test(sample), sample).toBe(true);
    expect(FOUNDATION_FORBIDDEN.test('aria-current={current ? "location" : undefined}')).toBe(false); // the word as a label is not the browser's location
    expect(namesSandbox('import { x } from "../../sandbox/src/a.js"')).toBe(true);
    expect(namesSandbox('"dependencies": { "@rdd-toolkit/sandbox": "*" }')).toBe(true);
    expect(namesSandbox("include: apps/sandbox/src")).toBe(true);
    expect(namesSandbox('import { x } from "./page/world/index.js"')).toBe(false);
    expect(namesSandbox('export * from "@rdd-toolkit/presentation/foundation";')).toBe(false);
  });
});

// ---- Story v2/008 (plan §7.3 VC-08 and VC-09): the city's boundaries ----------------------------------------------------------------------------------------------------

describe("Studio page city boundary (guard, Story v2/008, BR-3, FR-017, NFR-1, NFR-7)", () => {
  // Story v3/005 (Slice 10): the two-city composition is the presentation package's `./world`, and the rules that held its modules moved with them to
  // `packages/presentation/test/world/boundary.test.ts` (assertion change register). What stays here holds Studio's page: it names none of the composition's
  // reserved names, keeps no copy of its modules and draws the world through the package's entry.
  const page = (): Source[] => sourcesIn(path.join("src", "page"));
  const NAMES_THE_CITY = /show-runners|\[\s*["']knowledge["']\s*,\s*["']fundamental["']\s*\]|knowledge\/fundamental/;
  /** Ongoing's reserved names and its directory (Story v2/009, FR-007, BR-5): as the page would write them. */
  const NAMES_ONGOING = /knowledge\/ongoing|\[\s*["']knowledge["']\s*,\s*["']ongoing["']\s*\]|ISSUES\.md|RELEASE-BLOCKERS\.md|000-migration|02b-sandbox-notes/;
  /** The concepts of the abandoned design, and the objects that are actions: never in the page (Story v2/009, BR-5, BR-12). */
  const FORBIDDEN_OBJECTS = /\b(hoses?|gauges?)\b/i;
  const ACTION_OBJECTS = /ghost-building|launchpad/i;
  /** The composition's modules, which have one owner: the package (Story v3/005, FR-002). */
  const COMPOSITION = ["city.ts", "CityWorld.tsx", "ongoing.ts", "versions.ts", "shortcuts.ts", "quickJump.ts", "status.tsx", "ShortcutButton.tsx", "target.ts", "focusWrap.ts"];

  it("keeps no copy of a composition module, and draws the world through the package's `./world` (Story v3/005, FR-002)", () => {
    expect(page().map(({ name }) => name).filter((name) => COMPOSITION.includes(name))).toEqual([]);
    const layout = page().find(({ name }) => name === "WorldLayout.tsx")?.code ?? "";
    expect(importsOf(layout)).toContain("@rdd-toolkit/presentation/world");
    expect(layout).toMatch(/<World snapshot=/);
  });

  it("lets the review window's words import the shared shape's types and nothing else (Story v2/011)", () => {
    const words = page().filter(({ file }) => file.endsWith(path.join("workingTree", "words.ts")));
    expect(words).toHaveLength(1);
    expect(importsOf(words[0]!.code)).toEqual(["../../shared/workingTree.js"]);
    expect(words[0]!.code).toMatch(/^import type /m);
  });

  it("names Ongoing's directory and reserved names in no page source: they are the composition's (Story v2/009, FR-007, AC-007)", () => {
    expect(page().filter(({ code }) => NAMES_ONGOING.test(code)).map(({ name }) => name)).toEqual([]);
  });

  it("holds no remnant of the Knowledge window in any page source, and no `tree` module (Story v2/009, FR-022, AC-022)", () => {
    expect(page().map(({ name }) => name)).not.toContain("tree.tsx");
    for (const { file, code } of page()) expect(code.replace(/\/\/.*$/gm, ""), file).not.toMatch(/\bProjectState\b|\bAreaTree\b|world-knowledge|Expand Knowledge|Collapse Knowledge|open-entry|Documents open from the project view/);
    expect(['import { ProjectState } from "./tree";', "className=\"world-knowledge\""].every((sample) => /\bProjectState\b|world-knowledge/.test(sample))).toBe(true);
  });

  it("builds no hose, gauge or action object anywhere in the page, and imports nothing of the Sandbox (Story v2/009, BR-5, BR-12, AC-028)", () => {
    for (const { file, code } of page().filter(({ file: f }) => !f.includes(`${path.sep}terminal${path.sep}`))) {
      expect(code.replace(/\/\/.*$/gm, ""), file).not.toMatch(FORBIDDEN_OBJECTS);
    }
    for (const { file, code } of page()) expect(code.replace(/\/\/.*$/gm, ""), file).not.toMatch(ACTION_OBJECTS);
    for (const { file, code } of page()) expect(namesSandbox(code), file).toBe(false);
  });

  it("names the Fundamental directory and the reserved folder in no page source (BR-3)", () => {
    expect(page().filter(({ code }) => NAMES_THE_CITY.test(code)).map(({ name }) => name)).toEqual([]);
  });

  it("applies each rule to a planted sample, so a forbidden construct would be caught", () => {
    expect(NAMES_THE_CITY.test('const TOWER = "show-runners";')).toBe(true);
    expect(NAMES_THE_CITY.test('const FUNDAMENTAL = ["knowledge", "fundamental"] as const;')).toBe(true);
    expect(NAMES_THE_CITY.test('const path = "knowledge/fundamental/x";')).toBe(true);
    expect(NAMES_ONGOING.test('const ONGOING = ["knowledge", "ongoing"] as const;')).toBe(true);
    expect(NAMES_ONGOING.test('if (name === "ISSUES.md") return 1;')).toBe(true);
    expect(NAMES_ONGOING.test('write("000-migration")')).toBe(true);
    expect(NAMES_ONGOING.test('only: "fundamental"')).toBe(false);
    expect(ACTION_OBJECTS.test('{ kind: "ghost-building" }')).toBe(true);
    expect(FORBIDDEN_OBJECTS.test("const hose = tube()")).toBe(true);
    expect(FORBIDDEN_OBJECTS.test('{ kind: "factory" }')).toBe(false);
    expect(NAMES_THE_CITY.test('only: "fundamental"')).toBe(false);
  });
});


// ---- Story v2/010 (VC-11): the command dispatch's boundaries -------------------------------------------------------------------------------------------------------------

describe("Studio command dispatch boundary (guard, Story v2/010)", () => {
  const all = (): Source[] => sourcesIn("src");
  const commands = (): Source => server().find(({ file }) => file === path.join("src", "server", "commands.ts")) as Source;

  it("imports the Agents package in `server/commands.ts` alone, and never in the page, the shared modules or the terminal code (PD-3)", () => {
    const importers = all().filter(({ code }) => importsOf(code).some((module) => module.startsWith("@rdd-toolkit/agents")));
    expect(importers.map(({ file }) => file)).toEqual([path.join("src", "server", "commands.ts")]);
  });

  it("never ends, closes or signals a session: the dispatch starts one, or types into a running one (FR-017, AC-018; the typing since the 2026-12-19 fix)", () => {
    const book = server().find(({ file }) => file === path.join("src", "server", "conversations.ts")) as Source;
    const ENDING = /\.(end|endSync|close|disposeAll|forceEndSync|release|kill|write)\s*\(|signal(Pids|Groups)|killPids/;
    expect(book.code, book.file).not.toMatch(ENDING);
    // the one input the dispatch gives a session is the composed prompt of a running conversation, written by `#typed` and nowhere else
    const own = commands();
    expect(own.code, own.file).not.toMatch(/\.(end|endSync|close|disposeAll|forceEndSync|release|kill)\s*\(|signal(Pids|Groups)|killPids/);
    expect(own.code.match(/\.write\s*\(/g) ?? []).toHaveLength(1);
    expect(own.code.slice(own.code.indexOf("#typed(message"))).toMatch(/session\.write\(/);
  });

  it("names no model, effort level or agent flag anywhere in Studio: they are the adapter's declarations (FR-014, BR-5)", () => {
    for (const { file, code } of all()) {
      expect(code, file).not.toMatch(/\b(opus|sonnet|haiku)\b|--model|--effort|--session-id|--resume|--dangerously|--permission/i);
    }
  });

  it("holds the board's guidance in one page module, read by the board alone: no server module has a rule of it or refuses on a stage (UD-1, BR-12)", () => {
    const page = sourcesIn(path.join("src", "page"));
    // Story v3/005 (Slice 13): the guidance and the board are the presentation package's, whose `test/commands/commands.test.tsx` holds that the board alone reads it (assertion change register)
    const importers = page.filter(({ code }) => importsOf(code).some((module) => /(^|\/)guided(\.js)?$/.test(module)));
    expect(importers.map(({ name }) => name)).toEqual([]);
    expect(page.filter(({ code }) => /corrections go through Plan|needs an approved plan/.test(code)).map(({ name }) => name)).toEqual([]);
    for (const { file, code } of server()) {
      for (const module of importsOf(code)) expect(module, file).not.toMatch(/guided|page\//);
      expect(code, file).not.toMatch(/Not Started|Awaiting Approval|\bstages\[|no-longer-offered/);
    }
  });

  it("composes no command in the page: the exact text is the server's adapter answer, and the page stores nothing (PD-4, FR-026)", () => {
    const page = sourcesIn(path.join("src", "page"));
    for (const { file, code } of page) expect(code, file).not.toMatch(/commandPrompt|refusePrompt|`\/\$\{[^}]*command[^}]*\}\s+\$\{/);
    const composer = page.filter(({ file }) => file.includes(`${path.sep}commands${path.sep}`));
    expect(composer.length).toBeGreaterThan(0);
    for (const { file, code } of composer) expect(code, file).not.toMatch(/localStorage|sessionStorage|indexedDB|document\.cookie|\bfetch\s*\(|console\./);
  });

  it("reads no Skill, parses no command text from output and writes nothing: availability is the file's presence (FR-002, FR-028)", () => {
    expect(commands().code).not.toMatch(/\b(readFile|readFileSync|open|readdir|createReadStream)\s*\(|\bonOutput\b|\bsnapshot\s*\(/);
    expect(commands().code).toMatch(/lstat\(file\)/);
  });
});

// Story v2/011 (VC-24; FR-029, BR-4, AC-033, AC-034): where Git runs, what it may be asked, and that nothing else runs it.
describe("Studio working tree boundary (guard, Story v2/011)", () => {
  const all = (): Source[] => [...sourcesIn(path.join("src", "server")), ...sourcesIn(path.join("src", "shared")), ...sourcesIn(path.join("src", "page"))];
  const runner = (): Source => all().find(({ file }) => file.endsWith(GIT_RUNNER))!;
  const SEVEN = ["rev-parse", "config", "status", "check-attr", "diff", "restore", "clean"];
  const FORBIDDEN = /["'`](commit|push|pull|fetch|checkout|switch|branch|merge|rebase|reset|stash|tag|remote|gc|add|rm|submodule|--staged|-d|-x|-X|--global|--system|--add|--unset|--replace-all)["'`]/;

  it("runs it in one module, through one `execFile` without a shell", () => {
    const code = runner().code;
    expect([...code.matchAll(/\bexecFile\(/g)]).toHaveLength(1);
    expect(code).not.toMatch(/\b(spawn|spawnSync|exec|execSync|execFileSync|fork)\s*\(/);
    expect(code).toMatch(/shell: false/);
    expect(code).not.toMatch(/shell:\s*true/);
    for (const { file, code: other } of all()) if (!file.endsWith(GIT_RUNNER) && file.includes(`${path.sep}workingTree${path.sep}`)) expect(importsOf(other).filter((module) => /child_process|cluster|worker_threads/.test(module)), file).toEqual([]);
  });

  it("declares seven commands and no other: reads, one confirmed restore and one confirmed removal of untracked files", () => {
    const declared = /export const COMMANDS = \{([\s\S]*?)\} as const;/.exec(runner().code)![1]!;
    const firsts = [...declared.matchAll(/=> \["([a-z-]+)"/g)].map((match) => match[1]);
    expect(firsts).toEqual(SEVEN);
    expect(declared).not.toMatch(FORBIDDEN);
    expect(declared).toContain('["config", "-z", "--name-only", "--get-regexp", CONFIGURED_NAMES]');
    expect(declared).toContain('["restore", "--source=HEAD", "--worktree", "--", ...files]');
    expect(declared).toContain('["clean", "-f", "-q", "--", ...files]');
    for (const sample of ['["commit", "-m"]', '["restore", "--staged"]', '["clean", "-d"]', '["config", "--global"]']) expect(FORBIDDEN.test(sample), sample).toBe(true);
  });

  it("has Knowledge Search read contents only through Core's contained reader: it imports no filesystem, process or network module and writes nothing", () => {
    const search = all().find(({ file }) => file.endsWith(path.join("server", "search.ts")))!;
    expect(importsOf(search.code).filter((module) => /^node:/.test(module))).toEqual([]);
    expect(search.code).toContain("core.readExact(entry.path, { maxBytes: DOCUMENT_BYTES_MAX })");
    expect(search.code).not.toMatch(/replaceIfUnchanged|createIfAbsent|abandonPendingTemporaries/);
  });

  it("lets no other module name Git as a program or one of its arguments, and imports of the filesystem read only", () => {
    for (const { file, code } of all()) {
      if (file.endsWith(GIT_RUNNER) || file.endsWith(path.join("documents", "protected.ts"))) continue;
      expect(code, file).not.toMatch(/["'`]git["'`]|\brev-parse\b|check-attr|--porcelain/);
    }
    for (const { file, code } of all().filter(({ file: f }) => f.includes(`${path.sep}workingTree${path.sep}`))) {
      const fromFs = [...code.matchAll(/import \{([^}]*)\} from "node:fs(?:\/promises)?"/g)].flatMap((match) => match[1]!.split(",").map((name) => name.trim()));
      expect(fromFs.filter((name) => !["accessSync", "constants", "existsSync", "realpathSync", "statSync"].includes(name)), file).toEqual([]);
    }
  });
});


// Story v2.1/011 (plan 3.2, section 6; decisions D-4, C-1, AC-015, AC-024): the guards that fence the temporary area and the attachment modules.
describe("image attachments boundary (guard, Story v2.1/011)", () => {
  const attachments = (): Source[] => server().filter(({ file }) => file.includes(`${path.sep}attachments${path.sep}`));
  const named = (name: string): string => attachments().find((source) => source.name === name)?.code ?? "";

  it("finds the attachment modules", () => {
    expect(attachments().map(({ name }) => name)).toEqual(expect.arrayContaining(["format.ts", "limits.ts", "ownership.ts", "store.ts", "tree.ts"]));
  });

  it("references the operating system's temporary directory only in attachments/tree.ts, reporting/socket.ts and launcher/reentry.ts (AC-024; Story v2.2/005)", () => {
    const users = server().filter(({ code }) => /\btmpdir\b|\bos\.tmpdir\b|["']\/tmp["']|["']\/var\/folders/.test(code));
    expect(users.map(({ file }) => file).sort()).toEqual([path.join("src", "server", "attachments", "tree.ts"), path.join("src", "server", "launcher", "reentry.ts"), path.join("src", "server", "reporting", "socket.ts")]);
    expect([...named("tree.ts").matchAll(/os\.tmpdir\(\)/g)]).toHaveLength(1);
  });

  it("names the lock, its flags and the platform's behavior only in attachments/ownership.ts, which is the whole contract a replacement honors (C-1)", () => {
    for (const { file, code } of attachments()) {
      if (file.endsWith(ATTACH_OWNERSHIP)) continue;
      expect(code, file).not.toMatch(/O_EXLOCK|O_SHLOCK|\bEAGAIN\b|\bEWOULDBLOCK\b|0x20\b|0x10\b|\bflock\b|\bO_NONBLOCK\b/);
    }
    const ownership = named("ownership.ts");
    expect([...ownership.matchAll(/^export (?:async )?(?:function|const|interface|type) (\w+)/gm)].map((match) => match[1]).sort()).toEqual(["Liveness", "OWNER_FILE", "Ownership", "OwnershipOptions", "claim", "probe", "release"]);
    expect(ownership).toMatch(/const O_EXLOCK_DARWIN = 0x20;/);
    expect(ownership).toMatch(/const O_SHLOCK_DARWIN = 0x10;/);
    // Story v2.2/004: on Linux the lock is taken by flock.ts (its types and its function), the one module that runs the program.
    expect(importsOf(ownership).sort()).toEqual(["../flock.js", "../flock.js", "node:fs", "node:path"]);
    for (const { file, code } of attachments()) if (!file.endsWith(ATTACH_OWNERSHIP)) expect(code, file).not.toMatch(/\bplatform\b\s*[=!]==|process\s*\.\s*platform/);
  });

  it("makes, writes and removes only in attachments/tree.ts: files are created with wx and 0600, folders with 0700, nothing is overwritten", () => {
    for (const { file, code, name } of attachments()) {
      if (name === "tree.ts" || name === "ownership.ts") continue;
      expect(code, file).not.toMatch(/\bfrom "node:(fs|fs\/promises)"/);
      expect(code, file).not.toMatch(/\b(writeFile|writeFileSync|appendFile|mkdir|mkdirSync|rm|rmSync|rmdir|rmdirSync|unlink|unlinkSync|rename|chmod|createWriteStream)\b/);
    }
    const tree = named("tree.ts");
    expect([...tree.matchAll(/\bopen\(file, ([^)]*)\)/g)].map((match) => match[1])).toEqual(['"wx", 0o600']);
    const folders = [...tree.matchAll(/\bmkdir(?:Sync)?\(([^;]*)\);/g)].map((match) => match[1] ?? "");
    expect(folders).toHaveLength(3);
    for (const call of folders) expect(call.endsWith("{ mode: 0o700 }"), call).toBe(true);
    expect(tree).not.toMatch(/\b(chmod|chmodSync|symlink|symlinkSync|link|linkSync|rename|renameSync|copyFile|appendFile|readFile|readFileSync|createReadStream|readlink)\b/);
  });

  it("logs and prints nothing, has no timer, polls nothing, names no agent, reads no output and never writes a carriage return or any key to a session (FR-013, AC-013, AC-023)", () => {
    for (const { file, code } of attachments()) {
      expect(code, file).not.toMatch(/\bconsole\b|process\s*\.\s*(stdout|stderr|stdin)/);
      expect(code, file).not.toMatch(/\b(setTimeout|setInterval|setImmediate|clearTimeout|clearInterval|queueMicrotask)\b/);
      expect(code, file).not.toMatch(/\b(claude|codex|gemini|cursor|aider|copilot|opencode)\b/i);
      expect(code, file).not.toMatch(/\bonOutput\b|\bsnapshot\(|\.output\b|\bscreen\b/);
      expect(code, file).not.toMatch(/\\r|\\x0d|\\u000d|\bfromCharCode\(13\)/i);
      expect(importsOf(code), file).not.toContain("node:child_process");
    }
  });

  it("imports no agent, no page and no terminal module: it is handed a session and nothing else of the terminals", () => {
    for (const { file, code } of attachments()) {
      for (const module of importsOf(code)) expect(module, `${file} imports ${module}`).not.toMatch(/@rdd-toolkit\/agents|\/page\/|sandbox|\/test\//i);
    }
  });
});


// Story v2.1/011, Slice 4 (FR-006, FR-008, FR-013, AC-006, AC-008, AC-013): what the page's image attachment modules may do, and what no page code may add.
describe("the page's image attachments (guard, Story v2.1/011)", () => {
  const page = (): Source[] => sourcesIn(path.join("src", "page"));
  const attach = (): Source[] => page().filter(({ file }) => file.includes(`${path.sep}attach${path.sep}`));

  it("finds the attach modules", () => {
    expect(attach().map(({ name }) => name).sort()).toEqual(["drop.ts", "notice.ts", "protocol.ts", "transfer.ts"]);
  });

  it("reads no file by itself, makes no image, URL or thumbnail, has no timer, and reads nothing a program printed: the files are sliced a chunk at a time and nothing is shown of them", () => {
    for (const { file, code } of attach()) {
      expect(code, file).not.toMatch(/\bFileReader\b|createObjectURL|revokeObjectURL|\bnew Image\b|<img\b|\bblob:|\bdata:image/);
      expect(code, file).not.toMatch(/\b(setTimeout|setInterval|requestAnimationFrame|requestIdleCallback|clearTimeout|clearInterval)\b/);
      expect(code, file).not.toMatch(/\bsnapshot\b|\bonOutput\b|\bwatchTail\b|\bscreenTail\b|\bterminalNameOf\b/);
      expect(code, file).not.toMatch(/localStorage|sessionStorage|indexedDB|document\.cookie/);
      expect(code, file).not.toMatch(/\.name\b/);
      expect(code, file).not.toMatch(/\bWebSocket\b|\bfetch\(/);
    }
    expect(attach().find(({ name }) => name === "transfer.ts")?.code).toMatch(/\.slice\(at, Math\.min\(at \+ IMAGE_LIMITS\.chunkBytes, file\.size\)\)\.arrayBuffer\(\)/);
  });

  it("sends the image messages from the controller alone (through the transfer's ports) and names no image message anywhere else in the page", () => {
    const names = /image-(begin|end|abort)|IMAGE_FRAME_KIND|encodeChunk|encodeBegin/;
    for (const { file, code } of page()) {
      if (file.includes(`${path.sep}attach${path.sep}`) || file.endsWith(path.join("terminal", "controller.ts"))) continue;
      expect(code, file).not.toMatch(names);
    }
    const controller = page().find(({ file }) => file.endsWith(path.join("terminal", "controller.ts")))?.code ?? "";
    expect(controller).not.toMatch(names);
    expect(controller).toMatch(/new Transfers\(/);
  });

  it("has no attachment list, thumbnail, footer, removal control or pending state anywhere in the page (AC-008)", () => {
    for (const { file, code } of page()) {
      expect(code, file).not.toMatch(/\b(attachment-(list|footer|thumb)|attach-footer|thumbnail|removeAttachment|pendingAttachments?)\b/i);
      if (!file.includes(`${path.sep}attach${path.sep}`)) expect(code, file).not.toMatch(/\bcreateObjectURL\b|\bFileReader\b/);
    }
  });

  it("handles a drop in the attach modules and the terminal window alone, and installs the one page-wide guard in main.tsx", () => {
    const droppers = page().filter(({ code }) => /\b(onDrop|onDragOver|onDragEnter|onDragLeave|"dragover"|"drop")\b/.test(code)).map(({ file }) => path.relative(path.join("src", "page"), file));
    expect(droppers.sort()).toEqual([path.join("terminal", "TerminalWindow.tsx"), path.join("terminal", "attach", "drop.ts")]);
    const main = page().find(({ name }) => name === "main.tsx")?.code ?? "";
    expect([...main.matchAll(/installPageGuard\(/g)]).toHaveLength(1);
  });
});

describe("Studio launch boundary (guard, Story v2.2/005)", () => {
  const launch = (): Source[] => sourcesIn(path.join("src", "launch"));

  it("finds the launch modules", () => {
    expect(launch().map(({ name }) => name).sort()).toEqual(["dialog.ts", "entry.ts", "host.ts", "main.ts", "messages.ts", "shim.ts"]);
  });

  it("runs programs only in host.ts (the host, by the Node it was given) and dialog.ts (fixed system programs), never through a shell", () => {
    for (const { file, code, name } of launch()) {
      const runs = importsOf(code).filter((module) => /^(node:)?(child_process|cluster|worker_threads)$/.test(module));
      expect(runs.length > 0, file).toBe(name === "host.ts" || name === "dialog.ts");
      expect(code, file).not.toMatch(/shell\s*:\s*true|(^|[^.\w])exec\(|execSync|spawnSync/);
    }
    const dialog = launch().find(({ name }) => name === "dialog.ts")?.code ?? "";
    expect([...dialog.matchAll(/"(\/usr\/[^"]+)"/g)].map((match) => match[1])).toEqual(["/usr/bin/osascript", "/usr/bin/notify-send", "/usr/bin/zenity", "/usr/bin/kdialog"]);
    const host = launch().find(({ name }) => name === "host.ts")?.code ?? "";
    expect([...host.matchAll(/\bspawn\(([^;]*)\);/g)].map((match) => match[1])).toEqual(['node, [entry, "serve", root], { detached: true, stdio: ["ignore", "pipe", "ignore"], env: environment }']);
  });

  it("signals no process it did not start: the only signal to another is to the host's own child, and to itself on a second signal", () => {
    for (const { file, code, name } of launch()) {
      const signals = [...code.matchAll(/(\w+(?:\.\w+)*)\.kill\(([^)]*)\)/g)].map((match) => `${match[1]}(${match[2]})`);
      expect(signals, file).toEqual(name === "host.ts" ? ['child("SIGTERM")'] : name === "main.ts" ? ["process(process.pid, name)"] : []);
    }
  });

  it("names no credential word outside the address it opens, and writes no file but the log", () => {
    for (const { file, code, name } of launch()) {
      // ("graphical session" is the desktop's, not a page's)
      expect(code, file).not.toMatch(/capability|cookie|(?<!graphical[- ])session|password|secret/i);
      if (name !== "dialog.ts") expect(code, file).not.toMatch(/\b(writeFile|writeFileSync|appendFileSync|mkdirSync|rmSync|unlinkSync|renameSync|chmodSync)\b/);
    }
  });

  it("reads the environment only to pass it on to the host and to open a browser, naming the display variables and PATH alone", () => {
    for (const { file, code, name } of launch()) {
      expect(code.match(/process\s*\.\s*env/g) ?? [], file).toHaveLength(name === "main.ts" ? 1 : 0);
      expect([...code.matchAll(/environment\["(\w+)"\]/g)].map((match) => match[1]), file).toEqual(name === "main.ts" ? ["DISPLAY", "WAYLAND_DISPLAY"] : []);
    }
  });
});
