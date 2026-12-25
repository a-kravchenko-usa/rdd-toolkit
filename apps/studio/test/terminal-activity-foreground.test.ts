import { describe, expect, it } from "vitest";
import { createSystemForeground, parseForeground, parseKeyboard } from "../src/server/terminal/activity/foreground.js";

// Story v3.1.1/003, slice 1 (plan 3.1; FR-006, FR-020; NFR-8): reading what `ps` and `stty` answer about a terminal, on macOS and on Linux.
// What cannot be read is no answer, never "nothing".

describe("the process listing", () => {
  it("reads macOS lines, and Linux lines with the session", () => {
    expect(parseForeground("ttys001  101   101   205 Ss  \nttys001  205   205   205 T+\n\n", false)).toEqual([
      { tty: "ttys001", pid: 101, pgid: 101, tpgid: 205, stat: "Ss" },
      { tty: "ttys001", pid: 205, pgid: 205, tpgid: 205, stat: "T+" },
    ]);
    expect(parseForeground("pts/0     7     7    -1    7 Ss\n", true)).toEqual([{ tty: "pts/0", pid: 7, pgid: 7, tpgid: -1, sid: 7, stat: "Ss" }]);
  });

  it("is no answer when a line is not what was asked", () => {
    expect(parseForeground("ttys001 101 101 205 Ss\nps: something went wrong\n", false)).toBeUndefined();
    expect(parseForeground("pts/0 7 7 7 Ss\n", true)).toBeUndefined();
    expect(parseForeground("ttys001 101 101 205 7 Ss\n", false)).toBeUndefined();
  });
});

describe("the keyboard", () => {
  it("is taken with the line editor of the system off, and not taken with it on", () => {
    expect(parseKeyboard("speed 9600 baud;\nlflags: -icanon -isig -echo\niflags: icrnl\n")).toBe(true);
    expect(parseKeyboard("speed 38400 baud; rows 24;\nisig icanon iexten echo\n")).toBe(false);
    expect(parseKeyboard("speed 9600 baud;\n")).toBeUndefined();
  });
});

describe("asking the system", () => {
  it("is no answer for a name that is not a terminal's, and for a program that is not there", async () => {
    const port = createSystemForeground(1_000, 1024 * 1024);
    await expect(port.processes(["ttys001;id"])).resolves.toBeUndefined();
    await expect(port.processes([])).resolves.toBeUndefined();
    await expect(port.keyboardTaken("../etc/passwd")).resolves.toBeUndefined();
    const missing = createSystemForeground(1_000, 1024 * 1024, process.platform, { ps: "/nonexistent/ps", stty: "/nonexistent/stty" });
    await expect(missing.processes(["ttys999"])).resolves.toBeUndefined();
    await expect(missing.keyboardTaken("ttys999")).resolves.toBeUndefined();
  });
});
