import { describe, expect, it } from "vitest";
import { classifySpawnFailure, projectRootIsLaunchDirectory, resolveShell, terminalEnvironment } from "../src/server/terminal/shell.js";
import type { ShellPorts } from "../src/server/terminal/shell.js";

// Story v2/004, slice 2 (PD-7, FR-002, FR-003, AC-003, AC-004): which shell, with what environment, and the failure classes.

const ports = (options: { account?: string; env?: NodeJS.ProcessEnv; executable?: string[]; directory?: { dev: number; ino: number } | undefined }): ShellPorts => ({
  accountShell: () => options.account,
  environment: () => options.env ?? {},
  isExecutableFile: (candidate) => (options.executable ?? []).includes(candidate),
  directoryIdentity: () => options.directory,
});

describe("which shell runs (PD-7)", () => {
  it("is the account's login shell first, then SHELL only as a fallback, then /bin/zsh, /bin/bash and /bin/sh", () => {
    const all = ["/bin/fish", "/opt/mine", "/bin/zsh", "/bin/bash", "/bin/sh"];
    expect(resolveShell(ports({ account: "/bin/fish", env: { SHELL: "/opt/mine" }, executable: all }))).toBe("/bin/fish");
    expect(resolveShell(ports({ account: "/bin/fish", env: { SHELL: "/opt/mine" }, executable: all.slice(1) }))).toBe("/opt/mine");
    expect(resolveShell(ports({ account: undefined, env: { SHELL: "/opt/mine" }, executable: all.slice(1) }))).toBe("/opt/mine");
    expect(resolveShell(ports({ account: "/bin/fish", env: { SHELL: "/opt/mine" }, executable: all.slice(2) }))).toBe("/bin/zsh");
    expect(resolveShell(ports({ account: "/bin/fish", executable: all.slice(3) }))).toBe("/bin/bash");
    expect(resolveShell(ports({ account: "/bin/fish", executable: ["/bin/sh"] }))).toBe("/bin/sh");
  });

  it("never takes SHELL when it is not an absolute path to an executable regular file, and has no shell when none qualifies", () => {
    expect(resolveShell(ports({ account: undefined, env: { SHELL: "zsh" }, executable: ["zsh"] }))).toBeUndefined();
    expect(resolveShell(ports({ account: "/bin/fish", env: { SHELL: "/etc/passwd" }, executable: [] }))).toBeUndefined();
    expect(resolveShell(ports({ account: "", env: { SHELL: "" }, executable: ["/bin/sh"] }))).toBe("/bin/sh");
  });
});

describe("the environment (FR-003)", () => {
  it("is the process's environment unmodified, plus TERM and COLORTERM, with nothing else added when a UTF-8 locale exists", () => {
    const inherited = { PATH: "/usr/bin", HOME: "/h", LANG: "en_US.UTF-8", RDD_X: "1", TERM: "dumb" };
    expect(terminalEnvironment(inherited)).toEqual({ ...inherited, TERM: "xterm-256color", COLORTERM: "truecolor" });
  });

  it("drops undefined values and adds nothing derived from Studio", () => {
    const environment = terminalEnvironment({ A: "1", B: undefined, LANG: "C.UTF-8" });
    expect(Object.keys(environment).sort()).toEqual(["A", "COLORTERM", "LANG", "TERM"]);
  });

  it("adds LC_CTYPE=UTF-8 exactly when none of LC_ALL, LC_CTYPE and LANG is a UTF-8 value and LC_ALL is empty", () => {
    const cases: Array<[Record<string, string>, string | undefined]> = [
      [{}, "UTF-8"],
      [{ LANG: "C" }, "UTF-8"],
      [{ LANG: "" }, "UTF-8"],
      [{ LANG: "en_US.ISO8859-1" }, "UTF-8"],
      [{ LC_CTYPE: "C" }, "UTF-8"],
      [{ LANG: "en_US.UTF-8" }, undefined],
      [{ LANG: "en_US.utf8" }, undefined],
      [{ LC_CTYPE: "UTF-8" }, "UTF-8"],
      [{ LC_ALL: "en_US.UTF-8" }, undefined],
      [{ LC_ALL: "C" }, undefined],
      [{ LC_ALL: "C", LANG: "en_US.UTF-8" }, undefined],
      [{ LC_ALL: "", LANG: "C" }, "UTF-8"],
      [{ LC_CTYPE: "C", LANG: "en_US.UTF-8" }, undefined],
    ];
    for (const [locale, added] of cases) {
      const result = terminalEnvironment(locale, "darwin");
      const expected = added ?? locale["LC_CTYPE"];
      expect(result["LC_CTYPE"], JSON.stringify(locale)).toBe(expected);
      for (const name of ["LC_ALL", "LANG"]) expect(result[name], `${name} in ${JSON.stringify(locale)}`).toBe(locale[name]);
    }
  });

  it("adds the locale that glibc has, `C.UTF-8`, on Linux in exactly the same cases, because `UTF-8` is no locale there (Story v2.2/004, FR-009)", () => {
    const cases: Array<[Record<string, string>, string | undefined]> = [
      [{}, "C.UTF-8"],
      [{ LANG: "C" }, "C.UTF-8"],
      [{ LC_CTYPE: "C" }, "C.UTF-8"],
      [{ LC_CTYPE: "UTF-8" }, "UTF-8"],
      [{ LANG: "en_US.UTF-8" }, undefined],
      [{ LC_ALL: "C" }, undefined],
      [{ LC_ALL: "", LANG: "C" }, "C.UTF-8"],
    ];
    for (const [locale, added] of cases) expect(terminalEnvironment(locale, "linux")["LC_CTYPE"], JSON.stringify(locale)).toBe(added ?? locale["LC_CTYPE"]);
  });
});

describe("failure classes (FR-002): never a path or a stack", () => {
  it("classifies spawn failures", () => {
    expect(classifySpawnFailure(new Error("posix_spawnp failed."))).toBe("permission-denied");
    // node-pty 1.2.0-beta.19 (Story v2.2/004, D-2) words the same failure "posix_spawn failed: <reason>".
    expect(classifySpawnFailure(new Error("posix_spawn failed: Permission denied"))).toBe("permission-denied");
    expect(classifySpawnFailure(Object.assign(new Error("x"), { code: "EACCES" }))).toBe("permission-denied");
    expect(classifySpawnFailure(new Error("forkpty(3) failed."))).toBe("resource-limit");
    expect(classifySpawnFailure(Object.assign(new Error("x"), { code: "ENFILE" }))).toBe("resource-limit");
    expect(classifySpawnFailure(Object.assign(new Error("/Users/me/secret/path"), { code: "ENOENT" }))).toBe("no-usable-shell");
    expect(classifySpawnFailure("odd")).toBe("no-usable-shell");
  });
});

describe("the project root before spawning (PD-7)", () => {
  it("must be an accessible directory and, when an identity is known, the launch directory", () => {
    expect(projectRootIsLaunchDirectory("/p", undefined, ports({ directory: { dev: 1, ino: 2 } }))).toBe(true);
    expect(projectRootIsLaunchDirectory("/p", { dev: 1, ino: 2 }, ports({ directory: { dev: 1, ino: 2 } }))).toBe(true);
    expect(projectRootIsLaunchDirectory("/p", { dev: 1, ino: 3 }, ports({ directory: { dev: 1, ino: 2 } }))).toBe(false);
    expect(projectRootIsLaunchDirectory("/p", { dev: 2, ino: 2 }, ports({ directory: { dev: 1, ino: 2 } }))).toBe(false);
    expect(projectRootIsLaunchDirectory("/p", undefined, ports({ directory: undefined }))).toBe(false);
  });
});
