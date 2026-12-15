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

describe("Studio server boundary (guard)", () => {
  it("finds the server sources", () => {
    expect(server().map((s) => s.name)).toEqual(expect.arrayContaining(["claim.ts", "run.ts", "server.ts", "registry.ts"]));
  });

  it("runs a process only in the opener (one fixed executable, no shell, no environment option, no standard stream) and, for terminals, in processes.ts and pty.ts alone (Story v2/004)", () => {
    for (const { file, code, name } of server()) {
      const processModules = importsOf(code).filter((module) => /^(node:)?(child_process|cluster|worker_threads)$/.test(module));
      // Story v2/004: the terminal modules are held to their own, narrower guards below (`/bin/ps` in processes.ts, the one `spawn` in pty.ts).
      // Story v2/011 (AGENTS.md section 6, amended 2026-12-14): Working Tree Review's one Git runner is held to its own, narrower guards below.
      if (name === "opener.ts" || file.includes(`${path.sep}terminal${path.sep}`) || file.endsWith(GIT_RUNNER)) continue;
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
    // Story v2/007 added the visual foundation (`world/`): its file names join this list (assertion change register: an added list of names, nothing removed or relaxed).
    // Story v2/011 added `versions.ts`, then the flat documents, the planet's surface and its orientation, and removed `satellite.tsx` with the drawing it held (assertion change register).
    expect(page.map(({ name }) => name).sort()).toEqual(["App.tsx", "BackRoad.tsx", "Breadcrumbs.tsx", "CityWorld.tsx", "Cloud.tsx", "CloudPuff.tsx", "CommandLayer.tsx", "Compare.tsx", "DocumentLayer.tsx", "DocumentWorkspace.tsx", "FloatingWindow.tsx", "KiteSearch.tsx", "PaperComposer.tsx", "PaperFrame.tsx", "Preview.tsx", "ReviewWindow.tsx", "Scene.tsx", "SearchForm.tsx", "SeasonSwitch.tsx", "ShortcutButton.tsx", "StoryBoard.tsx", "TerminalCloud.tsx", "TerminalWindow.tsx", "TitleBar.tsx", "WorldBoundary.tsx", "WorldLayout.tsx", "actions.tsx", "animator.ts", "billboard.tsx", "blueprint.tsx", "board.ts", "box.ts", "browser-address.ts", "building.tsx", "capability-store.ts", "cargo.tsx", "catalog.tsx", "celestial.tsx", "chromeTokens.ts", "city.ts", "cloudShape.ts", "components.tsx", "composer.ts", "connection.ts", "controller.ts", "controller.ts", "controller.ts", "controller.ts", "controller.ts", "corner.ts", "defaults.ts", "diff.ts", "documents.tsx", "easel.tsx", "editor-config.ts", "env.tsx", "environment.tsx", "extras.ts", "factory.tsx", "facts.ts", "flight.ts", "flow.ts", "focusWrap.ts", "fruitTree.tsx", "gate.ts", "geometry.ts", "ground.ts", "guided.ts", "headquarters.tsx", "highlight.ts", "hubPermit.tsx", "index.ts", "index.ts", "kit.tsx", "label.tsx", "labels.ts", "lights.ts", "links.ts", "links.ts", "main.tsx", "markdown.ts", "materials.ts", "mix.ts", "navigation.ts", "observation.ts", "ongoing.ts", "padRocket.tsx", "palette.ts", "palette.ts", "paper.ts", "paper.tsx", "paperTiming.ts", "paths.ts", "planetTexture.tsx", "pose.ts", "position.ts", "protocol.ts", "protocol.ts", "protocol.ts", "quickJump.ts", "records.tsx", "releaseSequence.tsx", "releaseTab.tsx", "resultIcons.tsx", "rocket.tsx", "searchKite.tsx", "season.ts", "session.ts", "shortcuts.ts", "sign.tsx", "site.tsx", "skin.ts", "sky.ts", "sky.tsx", "skySatellite.tsx", "slimCloudShape.ts", "slug.ts", "source-editor.tsx", "squareSail.tsx", "states.ts", "status.tsx", "storyBoard.tsx", "storyCard.tsx", "style-sheets.ts", "tail.ts", "target.ts", "terminals.ts", "terrain.tsx", "text.ts", "theme.ts", "tokens.ts", "tower.tsx", "track.ts", "transition.ts", "useClock.ts", "useCloud.ts", "useLiveChanges.ts", "useNavigation.ts", "useOrientation.ts", "useReleaseSequence.ts", "useResolvedTheme.ts", "useSeason.ts", "versions.ts", "window.ts", "windows.ts", "words.ts", "words.ts", "workshop.tsx", "xterm-view.tsx"]);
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
      // Story v2/011: the working tree's modules say why a file is kept ("link") in string literals; what they import of the filesystem is guarded below.
      const scanned = file.includes(`${path.sep}documents${path.sep}`) || file.includes(`${path.sep}workingTree${path.sep}`) ? code.replace(/"[^"\n]*"|'[^'\n]*'|`[^`]*`/g, '""') : code;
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
      // Story v2/011: the Git runner names the program it runs; no other module does.
      if (!file.endsWith(GIT_RUNNER)) expect(code, file).not.toMatch(/["'`/.]git["'`/]|simple-git|isomorphic-git/);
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

  it("opens a document only from an address the page holds: no path field, no listing request and no `doc-list`, `doc-search` or `doc-tree` anywhere", () => {
    for (const { file, code } of documents()) {
      expect(code, file).not.toMatch(/doc-list|doc-search|doc-tree|doc-browse|<input[^>]*type="(text|search|file)"/);
    }
  });
});

// ---- Story v2/007 (plan §7.3 VC-01, VC-02, VC-05): the visual foundation's boundaries ---------------------------------------------------------------------------

/** What the foundation may import: React and its own files, nothing else. */
const foundationImportViolations = (code: string): string[] => importsOf(code).filter((module) => !(module === "react" || module.startsWith("./") || module.startsWith("../")));
/** The reserved RDD names and path patterns the foundation must not contain (it draws what it is given and recognizes nothing). */
const RESERVED_NAMES = /ISSUES\.md|RELEASE-BLOCKERS\.md|\b0\d[a-z]?-[a-z-]+\.md|implementation-log|sandbox-notes|"stories"|"fixes"|show-runners|@ongoing|@action|@sign|\^v\\d/;
/** What the foundation must not use: files, processes, network, storage, location, timers outside the animator, an HTML string, an inline style. */
const FOUNDATION_FORBIDDEN = /\bfetch\s*\(|\bWebSocket\b|XMLHttpRequest|\blocalStorage\b|\bsessionStorage\b|\bindexedDB\b|document\.cookie|(?:globalThis|window|document)\s*\.\s*location|\blocation\s*\.\s*(?:href|hash|assign|replace|reload)|innerHTML|outerHTML|insertAdjacentHTML|dangerouslySetInnerHTML|document\.write|\beval\s*\(|new\s+Function\b|<style|setAttribute\(\s*["']style|cssText|insertRule/;
const SCHEDULING = /\b(requestAnimationFrame|setTimeout|setInterval)\b/;
/** True when a relative import, resolved against the importing file's directory, lands outside `src/page/world/` (the foundation imports only its own files). */
const escapesFoundation = (fileDir: string, module: string): boolean => {
  if (!module.startsWith(".")) return false;
  return path.relative(path.join(packageRoot, "src", "page", "world"), path.resolve(fileDir, module)).startsWith("..");
};
/** The Sandbox as production code must never name it: a dependency, a path or an import specifier. */
const namesSandbox = (text: string): boolean => /@rdd-toolkit\/sandbox|apps\/sandbox|["'`][^"'`\n]*\/sandbox(\/|["'`])/i.test(text);

describe("Studio page world boundary (guard, Story v2/007)", () => {
  const world = (): Source[] => sourcesIn(path.join("src", "page", "world"));

  it("finds the foundation's sources", () => {
    expect(world().map(({ name }) => name)).toEqual(expect.arrayContaining(["index.ts", "catalog.tsx", "useNavigation.ts", "animator.ts", "Scene.tsx", "Cloud.tsx", "geometry.ts"]));
  });

  it("imports only React and its own files, and reads no project, server, storage, network or location (VC-01, FR-003)", () => {
    for (const { file, code } of world()) {
      expect(foundationImportViolations(code), file).toEqual([]);
      for (const module of importsOf(code)) {
        expect(module, `${file} imports ${module}`).not.toMatch(/sandbox|\/server\/|documents\/|terminal\//i);
        expect(escapesFoundation(path.dirname(path.join(packageRoot, file)), module), `${file} imports ${module}, which resolves outside the foundation`).toBe(false);
      }
      expect(code, file).not.toMatch(FOUNDATION_FORBIDDEN);
      expect(code, file).not.toMatch(/node:|process\.|import\.meta/);
    }
  });

  it("contains no reserved RDD name or path pattern: the consumer recognizes entries, the foundation draws what it is given (VC-01, BR-4)", () => {
    for (const { file, code } of world()) expect(code, file).not.toMatch(RESERVED_NAMES);
  });

  it("calls requestAnimationFrame, setTimeout and setInterval only in the one scheduler (VC-07, plan PI-1)", () => {
    for (const { file, code, name } of world()) {
      if (name === "animator.ts") continue;
      expect(code, file).not.toMatch(SCHEDULING);
    }
    const animator = world().find(({ name }) => name === "animator.ts")?.code ?? "";
    expect(animator).toMatch(SCHEDULING);
  });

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
    expect(readFileSync(bridge, "utf8")).toMatch(/export \* from "\.\.\/\.\.\/studio\/src\/page\/world\/index\.js"/);
    const direct: string[] = [];
    const scan = (dir: string): void => {
      for (const entry of readdirSync(dir, { withFileTypes: true })) {
        const full = path.join(dir, entry.name);
        if (entry.isDirectory()) scan(full);
        else if (/\.tsx?$/.test(entry.name) && full !== bridge && importsOf(readFileSync(full, "utf8")).some((module) => /page\/world\//.test(module))) direct.push(path.relative(root, full));
      }
    };
    scan(sandbox);
    expect(direct).toEqual([]);
  });

  it("applies each rule to a planted sample, so a forbidden construct would be caught (plan PI-3)", () => {
    expect(foundationImportViolations('import { x } from "../server/channel.js"; import fs from "node:fs";')).toEqual(["node:fs"]);
    expect(foundationImportViolations('import { createElement } from "react"; import { a } from "./kit.js";')).toEqual([]);
    const cloudDir = path.join(packageRoot, "src", "page", "world", "chrome", "cloud");
    expect(escapesFoundation(cloudDir, "../../look/skin.js")).toBe(false); // between the foundation's own folders
    expect(escapesFoundation(cloudDir, "./cloudShape.js")).toBe(false);
    expect(escapesFoundation(cloudDir, "../../../terminal/xterm-view.js")).toBe(true); // out of the foundation, into the page
    expect(escapesFoundation(cloudDir, "../../../../server/run.js")).toBe(true);
    expect(escapesFoundation(cloudDir, "react")).toBe(false);
    expect(RESERVED_NAMES.test('const name = "ISSUES.md";')).toBe(true);
    expect(RESERVED_NAMES.test('const doc = "01-spec.md";')).toBe(true);
    expect(RESERVED_NAMES.test('const kind = "construction-site";')).toBe(false);
    for (const sample of ["fetch('/x')", "new WebSocket(a)", "localStorage.x", "el.innerHTML = a", "<style>{css}</style>", "el.setAttribute('style', a)", "sheet.insertRule(a)", "location.hash", "globalThis.location"]) expect(FOUNDATION_FORBIDDEN.test(sample), sample).toBe(true);
    expect(FOUNDATION_FORBIDDEN.test('aria-current={current ? "location" : undefined}')).toBe(false); // the word as a label is not the browser's location
    expect(SCHEDULING.test("window.setTimeout(f, 1)")).toBe(true);
    expect(namesSandbox('import { x } from "../../sandbox/src/a.js"')).toBe(true);
    expect(namesSandbox('"dependencies": { "@rdd-toolkit/sandbox": "*" }')).toBe(true);
    expect(namesSandbox("include: apps/sandbox/src")).toBe(true);
    expect(namesSandbox('import { x } from "./page/world/index.js"')).toBe(false);
  });
});

// ---- Story v2/008 (plan §7.3 VC-08 and VC-09): the city's boundaries ----------------------------------------------------------------------------------------------------

describe("Studio page city boundary (guard, Story v2/008, BR-3, FR-017, NFR-1, NFR-7)", () => {
  const page = (): Source[] => sourcesIn(path.join("src", "page"));
  const outsideFoundation = (): Source[] => page().filter(({ file }) => !file.includes(`${path.sep}world${path.sep}`));
  const city = (): Source[] => page().filter(({ name }) => name === "city.ts" || name === "CityWorld.tsx" || name === "ongoing.ts");
  /** The one directory the city is drawn from, and the one reserved folder: as the page writes them. */
  const NAMES_THE_CITY = /show-runners|\[\s*["']knowledge["']\s*,\s*["']fundamental["']\s*\]|knowledge\/fundamental/;
  /** What the city modules may import: React, the page's observed model and tree vocabulary, each other and the foundation's one entry. */
  const cityImportViolations = (code: string): string[] =>
    importsOf(code).filter((module) => !(module === "react" || module === "./observation" || module === "../shared/targets.js" || module === "../shared/command-contract.js" || module === "./city.js" || module === "./CityWorld.js" || module === "./ongoing" || module === "./facts" || module === "./world/index.js" || SHORTCUT_MODULES.has(module) || TREE_MODULES.has(module) || SEARCH_MODULES.has(module)));
  /** Story v2/011: the shortcuts' pure words, the one-flip jump and the button over a shortcut, and the lifecycle questions they ask. Held to the same rule themselves. */
  const SHORTCUT_MODULES: ReadonlySet<string> = new Set(["./quickJump.js", "./ShortcutButton.js", "./shortcuts.js", "./versions.js"]);
  /** Story v2/011: the fruit tree's words and the type of the state they say. The words are held to the same rule: types of the shared shape only. */
  const TREE_MODULES: ReadonlySet<string> = new Set(["./workingTree/words.js", "../shared/workingTree.js"]);
  /** Story v2/011: where a chosen search result leads, pure, and the shape of a result. */
  const SEARCH_MODULES: ReadonlySet<string> = new Set(["./search/target.js", "../shared/search.js"]);
  /** Ongoing's reserved names and its directory (Story v2/009, FR-007, BR-5): as the page writes them. */
  const NAMES_ONGOING = /knowledge\/ongoing|\[\s*["']knowledge["']\s*,\s*["']ongoing["']\s*\]|ISSUES\.md|RELEASE-BLOCKERS\.md|000-migration|02b-sandbox-notes/;
  /** The concepts of the abandoned design, and the objects that are actions: never in the page or the foundation (Story v2/009, BR-5, BR-12). */
  const FORBIDDEN_OBJECTS = /\b(hoses?|gauges?)\b/i;
  /** The foundation DRAWS the two action objects (the Sandbox uses them); the page never builds them (BR-12). */
  const ACTION_OBJECTS = /ghost-building|launchpad/i;

  it("finds the city's three modules", () => {
    expect(city().map(({ name }) => name).sort()).toEqual(["CityWorld.tsx", "city.ts", "ongoing.ts"]);
  });

  it("holds the shortcuts' modules to the city's own import rule (Story v2/011)", () => {
    const shortcuts = page().filter(({ name }) => ["quickJump.ts", "ShortcutButton.tsx", "shortcuts.ts", "versions.ts"].includes(name));
    expect(shortcuts).toHaveLength(4);
    for (const { file, code } of shortcuts) expect(cityImportViolations(code), file).toEqual([]);
  });

  it("lets where a search result leads import only types, the jump's and the words (Story v2/011)", () => {
    const target = page().filter(({ file }) => file.endsWith(path.join("search", "target.ts")));
    expect(target).toHaveLength(1);
    expect(importsOf(target[0]!.code)).toEqual(["../../shared/search.js", "../quickJump.js", "../world/index.js", "./words.js"]);
    for (const line of target[0]!.code.split("\n").filter((l) => l.startsWith("import ") && !l.includes("./words.js"))) expect(line).toMatch(/^import type /);
  });

  it("lets the fruit tree's words import the shared shape's types and nothing else (Story v2/011)", () => {
    const words = page().filter(({ file }) => file.endsWith(path.join("workingTree", "words.ts")));
    expect(words).toHaveLength(1);
    expect(importsOf(words[0]!.code)).toEqual(["../../shared/workingTree.js"]);
    expect(words[0]!.code).toMatch(/^import type /m);
  });

  it("names Ongoing's directory and reserved names in exactly one page source, and in no file of the foundation (Story v2/009, FR-007, AC-007)", () => {
    expect(outsideFoundation().filter(({ code }) => NAMES_ONGOING.test(code)).map(({ name }) => name)).toEqual(["ongoing.ts"]);
    for (const { file, code } of page().filter(({ file: f }) => f.includes(`${path.sep}world${path.sep}`))) expect(code, file).not.toMatch(/knowledge\/ongoing|ISSUES\.md|RELEASE-BLOCKERS\.md|000-migration|\[\s*["']knowledge["']\s*,\s*["']ongoing["']\s*\]/);
  });

  it("holds no remnant of the Knowledge window in any page source, and no `tree` module (Story v2/009, FR-022, AC-022)", () => {
    expect(page().map(({ name }) => name)).not.toContain("tree.tsx");
    for (const { file, code } of page()) expect(code.replace(/\/\/.*$/gm, ""), file).not.toMatch(/\bProjectState\b|\bAreaTree\b|world-knowledge|Expand Knowledge|Collapse Knowledge|open-entry|Documents open from the project view/);
    expect(['import { ProjectState } from "./tree";', "className=\"world-knowledge\""].every((sample) => /\bProjectState\b|world-knowledge/.test(sample))).toBe(true);
  });

  it("builds no hose, gauge or action object anywhere in the page or the foundation, and imports nothing of the Sandbox (Story v2/009, BR-5, BR-12, AC-028)", () => {
    for (const { file, code } of page().filter(({ file: f }) => !f.includes(`${path.sep}terminal${path.sep}`))) {
      expect(code.replace(/\/\/.*$/gm, ""), file).not.toMatch(FORBIDDEN_OBJECTS);
    }
    // Story v2/010 (FR-005, FR-008, BR-9): the page places the action objects, in Ongoing's own rules and nowhere else.
    for (const { file, code, name } of outsideFoundation()) if (name !== "ongoing.ts") expect(code.replace(/\/\/.*$/gm, ""), file).not.toMatch(ACTION_OBJECTS);
    for (const { file, code } of page()) expect(namesSandbox(code), file).toBe(false);
  });

  it("names the Fundamental directory and the reserved folder in exactly one page source, and in no file of the foundation (BR-3)", () => {
    expect(outsideFoundation().filter(({ code }) => NAMES_THE_CITY.test(code)).map(({ name }) => name)).toEqual(["city.ts"]);
    for (const { file, code } of page().filter(({ file: f }) => f.includes(`${path.sep}world${path.sep}`))) expect(code, file).not.toMatch(/knowledge\/fundamental|\bTOWER\b|["']knowledge["']\s*,\s*["']fundamental["']/);
  });

  it("imports only React, the observed model, the tree's words, each other and the foundation's one entry: no connection, controller, protocol, document, terminal or server module (VC-08)", () => {
    for (const { file, code } of city()) {
      expect(cityImportViolations(code), file).toEqual([]);
      expect(code, file).not.toMatch(/["']node:|\bprocess\s*\.|import\.meta/);
    }
  });

  it("uses no storage, network, location, HTML string or inline style, sends nothing and writes nothing: its one outward call is the `onOpen` it is given (FR-017, NFR-1, VC-09)", () => {
    for (const { file, code } of city()) {
      expect(code, file).not.toMatch(FOUNDATION_FORBIDDEN);
      expect(code, file).not.toMatch(/\.send\s*\(|\.sendBinary\s*\(|\bFormData\b|\bBlob\b|\bnavigator\b|\bhistory\b|\bsetTimeout\b|\bsetInterval\b|requestAnimationFrame/);
      expect(namesSandbox(code), file).toBe(false);
    }
    expect(city().find(({ name }) => name === "CityWorld.tsx")?.code ?? "").toMatch(/onOpen\(action\.path\)/);
  });

  it("applies each rule to a planted sample, so a forbidden construct would be caught", () => {
    expect(cityImportViolations('import { a } from "./connection"; import { b } from "react"; import { c } from "./documents/controller.js";')).toEqual(["./connection", "./documents/controller.js"]);
    expect(cityImportViolations('import { a } from "./observation"; import { b } from "./world/index.js"; import { c } from "./facts";')).toEqual([]);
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
    expect(FOUNDATION_FORBIDDEN.test("localStorage.setItem(a, b)")).toBe(true);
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

  it("never ends, closes or signals a session: the dispatch only starts one (FR-017, AC-018)", () => {
    const book = server().find(({ file }) => file === path.join("src", "server", "conversations.ts")) as Source;
    for (const { code, file } of [commands(), book]) expect(code, file).not.toMatch(/\.(end|endSync|close|disposeAll|forceEndSync|release|kill|write)\s*\(|signal(Pids|Groups)|killPids/);
  });

  it("names no model, effort level or agent flag anywhere in Studio: they are the adapter's declarations (FR-014, BR-5)", () => {
    for (const { file, code } of all()) {
      expect(code, file).not.toMatch(/\b(opus|sonnet|haiku)\b|--model|--effort|--session-id|--resume|--dangerously|--permission/i);
    }
  });

  it("holds the board's guidance in one page module, read by the board alone: no server module has a rule of it or refuses on a stage (UD-1, BR-12)", () => {
    const page = sourcesIn(path.join("src", "page"));
    const importers = page.filter(({ code }) => importsOf(code).some((module) => /(^|\/)guided(\.js)?$/.test(module)));
    expect(importers.map(({ name }) => name)).toEqual(["StoryBoard.tsx"]);
    expect(page.filter(({ code }) => /corrections go through Plan|needs an approved plan/.test(code)).map(({ name }) => name)).toEqual(["guided.ts"]);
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
