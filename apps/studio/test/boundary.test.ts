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

describe("Studio server boundary (guard)", () => {
  it("finds the server sources", () => {
    expect(server().map((s) => s.name)).toEqual(expect.arrayContaining(["claim.ts", "run.ts", "server.ts", "registry.ts"]));
  });

  it("runs a process only in the opener (one fixed executable, no shell, no environment option, no standard stream) and, for terminals, in processes.ts and pty.ts alone (Story v2/004)", () => {
    for (const { file, code, name } of server()) {
      const processModules = importsOf(code).filter((module) => /^(node:)?(child_process|cluster|worker_threads)$/.test(module));
      // Story v2/004: the terminal modules are held to their own, narrower guards below (`/bin/ps` in processes.ts, the one `spawn` in pty.ts).
      if (name === "opener.ts" || file.includes(`${path.sep}terminal${path.sep}`)) continue;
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
    expect(code).toMatch(/spawn\(executable, \[launchAddress\], \{ stdio: "ignore", shell: false \}\)/);
    expect(code).not.toMatch(/shell:\s*true|\benv\s*:/);
  });

  it("keeps the page free of service workers, dynamic code, absolute URLs, browser storage and Sandbox, and has it contact only its own instance", () => {
    const page = sourcesIn(path.join("src", "page"));
    // Story v2/005 added the document workspace's modules (`documents/`); Story v2/004 had sixteen files.
    expect(page.map(({ name }) => name).sort()).toEqual(["App.tsx", "Compare.tsx", "DocumentWorkspace.tsx", "Preview.tsx", "TerminalArea.tsx", "ThemeControl.tsx", "browser-address.ts", "capability-store.ts", "components.tsx", "connection.ts", "controller.ts", "controller.ts", "diff.ts", "editor-config.ts", "flow.ts", "highlight.ts", "links.ts", "links.ts", "main.tsx", "markdown.ts", "navigation.ts", "observation.ts", "palette.ts", "paths.ts", "position.ts", "protocol.ts", "protocol.ts", "session.ts", "slug.ts", "source-editor.tsx", "style-sheets.ts", "terminals.ts", "theme.ts", "tree.tsx", "xterm-view.tsx"]);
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

  it("writes into the project only in claim.ts", () => {
    const writes = /\b(writeFile|writeFileSync|appendFile|appendFileSync|mkdir|mkdirSync|rm|rmSync|rmdir|rmdirSync|unlink|unlinkSync|rename|renameSync|ftruncate|ftruncateSync|truncate|truncateSync|writeSync|createWriteStream|copyFile|copyFileSync|symlink|symlinkSync|link|linkSync|chmod|chmodSync|utimes|utimesSync)\b/;
    for (const { file, code, name } of server()) {
      if (name === "claim.ts") continue;
      // The document modules name wire messages (`doc-link-outcomes`) in string literals; they hold no filesystem import (their own guard below), so literals are set aside here.
      const scanned = file.includes(`${path.sep}documents${path.sep}`) ? code.replace(/"[^"\n]*"|'[^'\n]*'|`[^`]*`/g, '""') : code;
      expect(scanned, file).not.toMatch(writes);
    }
  });

  it("reads no project file: the only reads are the claim's descriptor and Studio's own built page, whose directory comes from the module's own location", () => {
    const reads = /\b(readFile|readFileSync|readdir|readdirSync|opendir|opendirSync|createReadStream|readlink|readlinkSync)\b/;
    for (const { file, code, name } of server()) {
      if (name === "assets.ts") continue;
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

  it("listens only on the loopback literal, with no host taken from input, and names no wildcard address", () => {
    for (const { file, code } of server()) {
      expect(code, file).not.toMatch(/0\.0\.0\.0|["'`]::["'`]|\[::\]/);
      for (const call of code.matchAll(/\.listen\(\s*([^)]*)\)/g)) {
        expect(call[1] ?? "", file).toMatch(/host\s*:\s*LOOPBACK_HOST/);
      }
    }
    const withListen = server().filter(({ code }) => /\.listen\(/.test(code));
    expect(withListen.map(({ name }) => name).sort()).toEqual(["server.ts"]);
    const host = server().find(({ name }) => name === "server.ts");
    expect(host?.code).toMatch(/export const LOOPBACK_HOST = "127\.0\.0\.1"/);
  });

  it("makes no outbound connection: no client request, socket or resolver API", () => {
    for (const { file, code } of server()) {
      expect(code, file).not.toMatch(/\b(http|https)\s*\.\s*(request|get)\b|\bfetch\s*\(|\bnet\s*\.\s*(connect|createConnection)\b|\bconnect\s*\(\s*\{|\bnew\s+(Socket|WebSocket)\b/);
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
      } else expect(code, file).not.toMatch(/process\s*\.\s*env/);
      expect(code, file).not.toMatch(/["'`]\.rdd["'`/]|manifest\.json|studio\.lock/);
      // Story v2/003 (FR-001, plan §4.7): the one declaration of the observed areas is the single place a layout name may appear.
      const checked = name === "areas.ts" ? code.replace(AREA_DECLARATION, "") : code;
      expect(checked, file).not.toMatch(/["'`/](knowledge|fundamental|ongoing|stories|fixes)["'`/]/i);
    }
  });

  const AREA_DECLARATION = /export const OBSERVED_AREAS: readonly string\[\] = \["knowledge"\];/;

  it("declares the observed areas in exactly one module, once, and every other module takes them from it (Story v2/003, FR-001)", () => {
    const declaring = server().filter(({ code }) => /\bOBSERVED_AREAS\b\s*:/.test(code));
    expect(declaring.map(({ file }) => file)).toEqual([path.join("src", "server", "observation", "areas.ts")]);
    expect(declaring[0]?.code.match(AREA_DECLARATION)).toHaveLength(1);
    const users = server().filter(({ code, name }) => name !== "areas.ts" && /\bOBSERVED_AREAS\b/.test(code));
    // Story v2/005 (plan §2.2): the document paths take the Knowledge area's name from the same declaration (a second consumer, never a second declaration).
    for (const { file } of users) expect(file, "areas are used only by the observation modules and the document paths").toMatch(/observation[\\/]|documents[\\/]paths\.ts$/);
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

  it("reads no standard input and writes no standard stream of its own", () => {
    for (const { file, code } of server()) expect(code, file).not.toMatch(/process\s*\.\s*(stdin|stdout|stderr)|console\s*\./);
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
      expect(code, file).not.toMatch(/["'`/.]git["'`/]|simple-git|isomorphic-git/);
      for (const module of importsOf(code)) expect(module, file).not.toMatch(/(^|\/)(simple-git|isomorphic-git|nodegit|dugite)(\/|$)/);
    }
  });

  it("declares dependencies on workspace packages, and as third-party runtime code on exactly `ws` and the terminal packages Story v2/004 approved (PD-1, PD-2), each with an exact version", () => {
    const pkg = JSON.parse(readFileSync(path.join(packageRoot, "package.json"), "utf8")) as { dependencies?: Record<string, string> };
    expect(Object.keys(pkg.dependencies ?? {}).filter((name) => !name.startsWith("@rdd-toolkit/"))).toEqual(["@xterm/addon-serialize", "@xterm/addon-unicode11", "@xterm/headless", "node-pty", "ws"]);
    for (const [name, version] of Object.entries(pkg.dependencies ?? {})) if (!name.startsWith("@rdd-toolkit/")) expect(version, name).toMatch(/^\d+\.\d+\.\d+$/);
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
      const mine = name === "processes.ts";
      expect(importsOf(code).filter((module) => /^(node:)?(child_process|cluster|worker_threads)$/.test(module)).length > 0, file).toBe(mine);
      if (!mine) expect(code, file).not.toMatch(/\b(execFile|execFileSync|execSync|exec|spawnSync|fork)\s*\(|process\s*\.\s*kill\b/);
      if (name !== "pty.ts") expect(code, file).not.toMatch(/(^|[^.\w])spawn\s*\(/);
    }
    const processes = terminal().find(({ name }) => name === "processes.ts")?.code ?? "";
    expect([...processes.matchAll(/\bexecFile\(/g)]).toHaveLength(1);
    expect([...processes.matchAll(/\bexecFileSync\(/g)]).toHaveLength(1);
    expect([...processes.matchAll(/"\/bin\/ps"/g)]).toHaveLength(2);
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
      expect(code, file).not.toMatch(/\.send\(|encodeClient\(/);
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
      expect(code, file).not.toMatch(/\b(approve|deny|allow)Button|chat|<textarea|<input\b/i);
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
    expect(documents().map((s) => s.name).sort()).toEqual(expect.arrayContaining(["DocumentWorkspace.tsx", "Preview.tsx", "controller.ts", "editor-config.ts", "highlight.ts", "markdown.ts", "navigation.ts", "protocol.ts", "session.ts", "slug.ts", "source-editor.tsx"]));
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
      expect(code, file).not.toMatch(/\bid=\{|\bname=\{(?!"doc-mode")/);
    }
  });

  it("touches no browser storage, cookie or network of its own, and sends document messages only from the controller (through the connection's own send)", () => {
    for (const { file, code, name } of documents()) {
      expect(code, file).not.toMatch(/localStorage|sessionStorage|indexedDB|document\.cookie|\bfetch\s*\(|XMLHttpRequest|WebSocket|navigator\.sendBeacon/);
      if (name !== "controller.ts") expect(code, file).not.toMatch(/\.send\(|\.sendBinary\(/);
    }
  });

  it("opens a document only from an address the page holds: no path field, no listing request and no `doc-list`, `doc-search` or `doc-tree` anywhere", () => {
    for (const { file, code } of documents()) {
      expect(code, file).not.toMatch(/doc-list|doc-search|doc-tree|doc-browse|<input[^>]*type="(text|search|file)"/);
    }
  });
});
