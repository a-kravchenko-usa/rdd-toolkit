import { chmodSync, existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { createSystemOpener } from "../src/server/opener.js";

// Story v2/002, slice 4: the system opener, with test executables in place of /usr/bin/open (FR-013, FR-015, PD-4; AC-018, AC-020).

// Story v2.2/004: the opener is `/usr/bin/open` on macOS and `/usr/bin/xdg-open` on Linux; a stand-in executable replaces either. On Linux a graphical session must exist
// (`DISPLAY` or `WAYLAND_DISPLAY`), which these tests give; the real platform decides which program the shipped command would run.
const create = (options: Parameters<typeof createSystemOpener>[0] = {}): ReturnType<typeof createSystemOpener> => createSystemOpener({ environment: { DISPLAY: ":0" }, ...options });
const created: string[] = [];
afterEach(() => {
  for (const directory of created.splice(0)) rmSync(directory, { recursive: true, force: true });
});

/** A directory with an executable named `open` whose body is `body`; `record` is a file in that directory. */
function stand(body: (record: string) => string): { file: string; record: string; directory: string } {
  const directory = mkdtempSync(path.join(os.tmpdir(), "rdd-studio-opener-"));
  created.push(directory);
  const file = path.join(directory, "open");
  const record = path.join(directory, "record");
  writeFileSync(file, `#!/bin/sh\n${body(record)}\n`);
  chmodSync(file, 0o755);
  return { file, record, directory };
}

const ADDRESS = "http://127.0.0.1:4321/launch?key=abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQ";
const sleep = (ms: number): Promise<void> => new Promise((resolve) => setTimeout(resolve, ms));
const alive = (pid: number): boolean => {
  try {
    process.kill(pid, 0);
    return true;
  } catch {
    return false;
  }
};
async function waitForFile(file: string): Promise<void> {
  for (let i = 0; i < 500 && !existsSync(file); i++) await sleep(10);
}

describe("the system opener (macOS and Linux)", () => {
  it("runs the executable once, with the launch address as its only argument and the environment unchanged, and reports success when it exits 0", async () => {
    const { file, record } = stand((r) => `printf '%s\\n' "$#" "$1" "$HOME" "$PATH" >> '${r}'`);
    const opener = create({ executable: file });
    expect(await opener(ADDRESS)).toEqual({ ok: true });
    expect(readFileSync(record, "utf8").split("\n").slice(0, 4)).toEqual(["1", ADDRESS, process.env["HOME"] ?? "", process.env["PATH"] ?? ""]);
    expect(readFileSync(record, "utf8").trim().split("\n")).toHaveLength(4);
  });

  it("passes the address as one argument and runs no shell: metacharacters are inert", async () => {
    const { file, record, directory } = stand((r) => `printf '%s' "$1" > '${r}'`);
    const hostile = `http://127.0.0.1:1/?a=;touch ${path.join(directory, "PWNED")} && echo $(id) | cat`;
    expect(await create({ executable: file })(hostile)).toEqual({ ok: true });
    expect(readFileSync(record, "utf8")).toBe(hostile);
    expect(existsSync(path.join(directory, "PWNED"))).toBe(false);
  });

  it("reports an opener that is missing, exits non-zero, or is ended by a signal, in one line, without throwing", async () => {
    expect(await create({ executable: path.join(os.tmpdir(), "rdd-studio-no-such-opener") })(ADDRESS)).toEqual({ ok: false, reason: "the opener is missing" });
    expect(await create({ executable: stand(() => "exit 3").file })(ADDRESS)).toEqual({ ok: false, reason: "the opener exited with status 3" });
    expect(await create({ executable: stand(() => "kill -9 $$").file })(ADDRESS)).toEqual({ ok: false, reason: "the opener was ended by SIGKILL" });
    const notExecutable = stand(() => "exit 0");
    chmodSync(notExecutable.file, 0o644);
    const result = await create({ executable: notExecutable.file })(ADDRESS);
    expect(result).toEqual({ ok: false, reason: "the opener could not be run (EACCES)" });
  });

  it("ends an opener that does not return within the limit, and reports it", async () => {
    const { file, record } = stand((r) => `echo $$ > '${r}'; exec sleep 60`);
    const opener = create({ executable: file, timeoutMs: 300 });
    const started = Date.now();
    expect(await opener(ADDRESS)).toEqual({ ok: false, reason: "the opener did not return within 300 ms" });
    expect(Date.now() - started).toBeLessThan(3000);
    const pid = Number(readFileSync(record, "utf8").trim());
    for (let i = 0; i < 100 && alive(pid); i++) await sleep(20);
    expect(alive(pid)).toBe(false);
  });

  it("names the limit in seconds when it is a whole number of them", async () => {
    const { file } = stand(() => "exec sleep 60");
    expect(await create({ executable: file, timeoutMs: 1000 })(ADDRESS)).toEqual({ ok: false, reason: "the opener did not return within 1 seconds" });
  });

  it("ends a running opener with the instance (gently), and at once on a forced ending", async () => {
    for (const how of ["end", "kill"] as const) {
      const { file, record } = stand((r) => `echo $$ > '${r}'; exec sleep 60`);
      const opener = create({ executable: file, timeoutMs: 60_000 });
      const pending = opener(ADDRESS);
      await waitForFile(record);
      const pid = Number(readFileSync(record, "utf8").trim());
      expect(alive(pid)).toBe(true);
      opener[how]();
      expect(await pending).toMatchObject({ ok: false });
      for (let i = 0; i < 100 && alive(pid); i++) await sleep(20);
      expect(alive(pid), how).toBe(false);
    }
  });

  it("has nothing to end before it was used, and ending twice is harmless", () => {
    const opener = create({ executable: "/usr/bin/true" });
    expect(() => {
      opener.end();
      opener.kill();
    }).not.toThrow();
  });
});

describe.skipIf(process.platform !== "linux")("without a graphical session (Linux, FR-003)", () => {
  it.each([[{}], [{ DISPLAY: "" }], [{ WAYLAND_DISPLAY: "" }]])("runs nothing and says so when the environment is %j", async (environment) => {
    const { file, record } = stand((r) => `echo ran >> '${r}'`);
    expect(await createSystemOpener({ executable: file, environment })(ADDRESS)).toEqual({ ok: false, reason: "there is no graphical session to open a browser in" });
    expect(existsSync(record)).toBe(false);
  });

  it.each([[{ DISPLAY: ":0" }], [{ WAYLAND_DISPLAY: "wayland-0" }]])("runs the opener once when the environment is %j, with the address as its only argument", async (environment) => {
    const { file, record } = stand((r) => `printf '%s\\n' "$#" "$1" >> '${r}'`);
    expect(await createSystemOpener({ executable: file, environment })(ADDRESS)).toEqual({ ok: true });
    expect(readFileSync(record, "utf8").trim().split("\n")).toEqual(["1", ADDRESS]);
  });
});

describe("another platform (FR-015)", () => {
  it("runs nothing and says that opening a browser is not available there", async () => {
    const { file, record } = stand((r) => `echo ran > '${r}'`);
    for (const platform of ["win32", "freebsd"] as const) {
      expect(await createSystemOpener({ executable: file, platform })(ADDRESS)).toEqual({ ok: false, reason: "opening a browser is not available on this platform" });
    }
    expect(existsSync(record)).toBe(false);
  });
});
