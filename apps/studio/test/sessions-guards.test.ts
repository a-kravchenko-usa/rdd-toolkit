import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

// Story v3/007 (plan section 4; FR-007, FR-009, FR-010; AC-004, AC-006, AC-010): the guards of the Session Management window and the rename. They read sources, run nothing.

const src = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "src");
const read = (...parts: string[]): string => readFileSync(path.join(src, ...parts), "utf8");
const inFolder = (...parts: string[]): Array<{ file: string; code: string }> =>
  readdirSync(path.join(src, ...parts)).filter((name) => /\.tsx?$/.test(name)).map((name) => ({ file: path.join(...parts, name), code: read(...parts, name) }));
/** The code without its comments (a comment may name what a rule forbids, to say that it is forbidden). */
const bare = (code: string): string => code.replace(/\/\*[\s\S]*?\*\//g, "").replace(/(^|[^:"'`])\/\/.*$/gm, "$1");

describe("the Session Management window's sources (FR-007, AC-004, AC-010)", () => {
  const window_ = inFolder("page", "sessions");

  it("finds the window's modules", () => {
    expect(window_.map(({ file }) => path.basename(file)).sort()).toEqual(["SessionsWindow.tsx", "words.ts"]);
  });

  it("holds no word or control for the deferred functions: archiving, restoring, deleting (spec section 4)", () => {
    for (const { file, code } of window_) expect(bare(code), file).not.toMatch(/archiv|restor|delet|\btrash\b/i);
  });

  it("requests nothing, keeps nothing and runs no timer: no channel, no network, no storage, no timer, no animation frame", () => {
    for (const { file, code } of window_) {
      expect(bare(code), file).not.toMatch(/\b(setTimeout|setInterval|requestAnimationFrame|requestIdleCallback|fetch|XMLHttpRequest|WebSocket|localStorage|sessionStorage|indexedDB|navigator|document\.cookie)\b/);
      expect(bare(code), file).not.toMatch(/from\s+["'][^"']*(connection|channel|capability-store)[^"']*["']/);
      expect(bare(code), file).not.toMatch(/@rdd-toolkit\/agents|@rdd-toolkit\/core/);
    }
  });
});

describe("what the rename holds and does not (FR-009, FR-010; AC-006)", () => {
  const touched = [
    { file: "server/commands.ts", code: read("server", "commands.ts") },
    { file: "server/conversations.ts", code: read("server", "conversations.ts") },
    { file: "server/commands-protocol.ts", code: read("server", "commands-protocol.ts") },
    { file: "page/commands/controller.ts", code: read("page", "commands", "controller.ts") },
    ...inFolder("page", "sessions"),
  ];

  it("logs and prints nothing: a name, an identity or an agent's output reaches no log, error or stream", () => {
    for (const { file, code } of touched) expect(bare(code), file).not.toMatch(/\bconsole\s*\.|process\s*\.\s*(stdout|stderr)|\bdebug\s*\(/);
  });

  it("is run in one place: the service is the only caller of the agent's command, and the page's controller the only sender of the message", () => {
    const callers = (needle: RegExp): string[] => {
      const found: string[] = [];
      const walk = (folder: string): void => {
        for (const entry of readdirSync(path.join(src, folder), { withFileTypes: true })) {
          const relative = path.join(folder, entry.name);
          if (entry.isDirectory()) walk(relative);
          else if (/\.tsx?$/.test(entry.name) && needle.test(bare(read(relative)))) found.push(relative);
        }
      };
      walk(".");
      return found;
    };
    expect(callers(/\brunAgentCommand\s*\(/)).toEqual([path.join("server", "commands.ts")]);
    expect(callers(/encodeClient\(\{\s*type:\s*"session-name"/)).toEqual([path.join("page", "commands", "controller.ts")]);
  });

  it("signals, ends and writes to no session: the service's name-change method never touches a terminal or a process", () => {
    const code = bare(read("server", "commands.ts"));
    const method = code.slice(code.indexOf("async nameSession("), code.indexOf("#location(") === -1 ? undefined : code.indexOf("#location(", code.indexOf("async nameSession(")));
    expect(method.length).toBeGreaterThan(500);
    expect(method).not.toMatch(/\.end\(|\.endSync\(|\.write\(|\.close\(|process\s*\.\s*kill|\.kill\(|\.signal\(|registry/);
    // it uses the one runner, bounded by a time limit and the service's own abort signal
    expect(method).toMatch(/runAgentCommand\(/);
    expect(method).toMatch(/timeLimitMs/);
    expect(method).toMatch(/signal:\s*this\.#disposal\.signal/);
  });

  it("starts no timer of its own: the service's name-change method and the book hold no setTimeout or setInterval", () => {
    const code = bare(read("server", "commands.ts"));
    const method = code.slice(code.indexOf("async nameSession("), code.indexOf("#location(", code.indexOf("async nameSession(")));
    expect(method).not.toMatch(/setTimeout|setInterval|scheduler/);
    expect(bare(read("server", "conversations.ts"))).not.toMatch(/setTimeout|setInterval/);
  });
});
