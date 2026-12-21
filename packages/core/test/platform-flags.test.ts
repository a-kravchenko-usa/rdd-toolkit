import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

// Story v2.2/004, slice 3 (AC-004, AC-021): a static check that the macOS flag value is used only in macOS-guarded code, so that a macOS-only
// mechanism is never used on Linux, and that the Linux module names no other platform.

const root = path.resolve(import.meta.dirname, "..", "src");
function sources(): Array<{ file: string; code: string }> {
  return readdirSync(root, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile() && entry.name.endsWith(".ts"))
    .map((entry) => {
      const file = path.join(entry.parentPath, entry.name);
      const code = readFileSync(file, "utf8").replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "").replace(/\s\/\/.*$/gm, "");
      return { file: path.relative(root, file).split(path.sep).join("/"), code };
    });
}

describe("the macOS open flag is reached only on macOS", () => {
  it("is written out in exactly two modules, the two that open project paths", () => {
    expect(sources().filter(({ code }) => /0x20000000/.test(code)).map(({ file }) => file).sort()).toEqual(["documents/access.ts", "initialization/project-file-system.ts"]);
  });

  it("is combined with an open only where the platform is not Linux", () => {
    const access = sources().find(({ file }) => file === "documents/access.ts")?.code ?? "";
    const uses = access.split("\n").filter((line) => /O_NOFOLLOW_ANY/.test(line));
    expect(uses).toHaveLength(2); // its definition and the one open that uses it
    expect(uses[1]).toMatch(/LINUX \? linuxOpen\(target, flags\) : fs\.openSync\(target, flags \| O_NOFOLLOW_ANY\)/);

    const port = sources().find(({ file }) => file === "initialization/project-file-system.ts")?.code ?? "";
    const opens = [...port.matchAll(/open\(target, DIRECTORY_OPEN\)/g)];
    expect(opens).toHaveLength(1);
    const linuxBranch = port.indexOf("if (linux) {", port.indexOf("const openDirectory"));
    const fallThrough = port.indexOf("open(target, DIRECTORY_OPEN)");
    expect(linuxBranch, "the Linux branch of openDirectory").toBeGreaterThan(-1);
    expect(linuxBranch, "the Linux branch returns before the macOS open can run").toBeLessThan(fallThrough);
    expect(port.slice(linuxBranch, fallThrough)).toMatch(/return\s*\{\s*status:\s*"opened"/);
  });

  it("names no other platform in the Linux module", () => {
    const linux = sources().find(({ file }) => file === "initialization/linux-file-system.ts")?.code ?? "";
    expect(linux.length).toBeGreaterThan(0);
    expect(linux).not.toMatch(/win32|windows|darwin|O_NOFOLLOW_ANY|0x20000000/i);
  });
});
