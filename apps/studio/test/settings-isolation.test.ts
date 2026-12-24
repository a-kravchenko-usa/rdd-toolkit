import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

// Story v3.1/007 (plan §7.1): Studio reads a file of the real user. Every start of Studio in a test therefore has a place of its own: the `settingsFolder` hook for one in the test's
// process, an own HOME for one that runs the command. This guard reads the harnesses and fails for a start without one.

const repository = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..", "..");
const PLACES = ["apps/studio/test", "apps/cli/test", "tests/browser/src", "tests/browser/test", "tools/distribution/src", "tools/distribution/test"];
const THIS = "settings-isolation.test.ts";

const sources = PLACES.flatMap((place) =>
  readdirSync(path.join(repository, place), { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile() && /\.(ts|mjs)$/.test(entry.name) && entry.name !== THIS)
    .map((entry) => path.join(entry.parentPath, entry.name))
    .filter((file) => !file.includes(`${path.sep}node_modules${path.sep}`) && !file.includes(`${path.sep}dist${path.sep}`))
    .map((file) => ({ name: path.relative(repository, file).split(path.sep).join("/"), text: readFileSync(file, "utf8") })),
);

/** The text from the bracket at `open` to the one that closes it. Brackets inside strings are rare in these harnesses and only widen what is read. */
function bracketed(text: string, open: number): string {
  const closing: Record<string, string> = { "(": ")", "{": "}", "[": "]" };
  const first = text[open] ?? "";
  let depth = 0;
  for (let i = open; i < text.length; i++) {
    if (text[i] === first) depth++;
    else if (text[i] === closing[first] && --depth === 0) return text.slice(open, i + 1);
  }
  return text.slice(open);
}

/** What a call passes: its argument, or the object a variable of that name was given in the same file. */
function requestOf(text: string, argument: string): string {
  const name = /^\(\s*(\w+)\s*\)$/.exec(argument)?.[1];
  if (name === undefined) return argument;
  const made = new RegExp(`const ${name}\\b[^=]*=\\s*\\{`).exec(text);
  return made === null ? argument : bracketed(text, made.index + made[0].length - 1);
}

/** Studio's own `runStudio`, not the helper of the same name that the command's tests give a stand-in for Studio. */
const inProcess = sources.filter((source) => /import \{[^}]*\brunStudio\b[^}]*\} from "(@rdd-toolkit\/studio|[./]*\/src\/server\/run\.js)"/.test(source.text));

describe("no test starts Studio with the developer's own settings", () => {
  it("finds the harnesses it guards", () => {
    expect(inProcess.map((source) => source.name)).toEqual(expect.arrayContaining(["apps/studio/test/clients.ts", "apps/studio/test/lifecycle.test.ts", "tests/browser/src/studio.ts"]));
  });

  it("gives every start in the test's own process a settings folder", () => {
    const without: string[] = [];
    for (const source of inProcess) {
      for (const call of source.text.matchAll(/\brunStudio\(/g)) {
        const request = requestOf(source.text, bracketed(source.text, call.index + call[0].length - 1));
        if (!/\bsettingsFolder\b/.test(request)) without.push(`${source.name}:${source.text.slice(0, call.index).split("\n").length}`);
      }
    }
    expect(without).toEqual([]);
  });

  it("gives every start of the command a HOME of its own", () => {
    const without: string[] = [];
    for (const source of sources) {
      // a process started with the word `studio` among its arguments: its own call names HOME, or names an environment that does
      for (const call of source.text.matchAll(/\b(exec|start|spawn|spawnSync|execFileSync|runUnderPty)\(/g)) {
        const argument = bracketed(source.text, call.index + call[0].length - 1);
        if (!/["']studio["']\s*[,\]]/.test(argument)) continue;
        // the call's own words, or those of the helper of this file that it calls; with them, what any environment they name was given
        const callee = call[1] ?? "";
        const local = new RegExp(`const ${callee} = [\\s\\S]{0,400}`).exec(source.text)?.[0];
        const said = /\benv\b/.test(argument) || local === undefined ? argument : local;
        const names = [...said.matchAll(/\benv:\s*(\w+)|\.\.\.(\w+)|[{,]\s*(env)\s*[,}]/g)].map((match) => match[1] ?? match[2] ?? match[3] ?? "");
        const given = names.map((name) => new RegExp(`(const|let) ${name}\\b[^\\n]*`).exec(source.text)?.[0] ?? "");
        if (![said, ...given].some((text) => /\bHOME\b/.test(text))) without.push(`${source.name}:${source.text.slice(0, call.index).split("\n").length}`);
      }
      // a harness that builds the arguments first and starts them later still names a HOME (a file that can start no process gives only a stand-in for Studio)
      const starts = /from "(node:child_process|\.\/[\w-]*(process|studio)-helpers\.js)"/.test(source.text);
      if (starts && /["']studio["'],\s*["']--no-open["']/.test(source.text) && !/\bHOME\b/.test(source.text) && !/from "\.\/studio-helpers\.js"/.test(source.text)) without.push(source.name);
    }
    expect(without).toEqual([]);
  });

  it("keeps the command's shared harness on an own HOME, and the process environment from naming another data folder", () => {
    const read = (file: string): string => sources.find((source) => source.name === file)?.text ?? "";
    expect(read("apps/cli/test/studio-helpers.ts")).toMatch(/const env = cleanEnv\(\{ HOME: options\.home,/);
    expect(read("apps/cli/test/studio-helpers.ts")).toMatch(/\n {2}home: string;\n/);
    expect(read("apps/cli/test/process-helpers.ts")).toContain('if (extra["XDG_DATA_HOME"] === undefined) delete env["XDG_DATA_HOME"];');
  });
});
