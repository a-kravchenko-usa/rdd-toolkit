import { chmodSync, existsSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { programRefusal, runAgentCommand, startAgentProcess } from "../src/process.js";

// Story v2.2/004, slice 5 (plan §4, FR-014, AC-014): an executable file that the system cannot run as a program is not usable and is a start failure, on Linux as on macOS.
// Linux's C library would hand such a file to /bin/sh; here it is refused before the start, and no shell ever runs it.

const created: string[] = [];
afterEach(() => {
  for (const directory of created.splice(0)) rmSync(directory, { recursive: true, force: true });
});
const folder = (): string => {
  const directory = mkdtempSync(path.join(os.tmpdir(), "rdd-agents-program-"));
  created.push(directory);
  return directory;
};
const executable = (name: string, bytes: Buffer | string): string => {
  const file = path.join(folder(), name);
  writeFileSync(file, bytes);
  chmodSync(file, 0o755);
  return file;
};
const elf = (machine: number, endian: 1 | 2 = 1): Buffer => {
  const head = Buffer.alloc(64);
  head.write("\x7fELF", 0, "latin1");
  head[4] = 2;
  head[5] = endian;
  head.writeUInt16LE(machine, 18);
  return head;
};

describe("which executable files are started (Linux)", () => {
  it("starts a `#!` script and an ELF program made for this processor, and refuses everything else with ENOEXEC", () => {
    const here = process.arch === "arm64" ? 0xb7 : 0x3e;
    const other = process.arch === "arm64" ? 0x3e : 0xb7;
    expect(programRefusal(executable("script", "#!/bin/sh\nexit 0\n"), "linux")).toBeUndefined();
    expect(programRefusal(executable("program", elf(here)), "linux")).toBeUndefined();
    if (process.platform === "linux") expect(programRefusal(process.execPath, "linux"), "the Node.js binary of this machine is such a program").toBeUndefined();
    expect(programRefusal(executable("empty", ""), "linux")).toBe("ENOEXEC");
    expect(programRefusal(executable("text", "echo this is not a program\ntouch /tmp/never\n"), "linux")).toBe("ENOEXEC");
    expect(programRefusal(executable("one-byte", "#"), "linux")).toBe("ENOEXEC");
    expect(programRefusal(executable("wrong-processor", elf(other)), "linux")).toBe("ENOEXEC");
    expect(programRefusal(executable("big-endian", elf(here, 2)), "linux")).toBe("ENOEXEC");
    expect(programRefusal(executable("short-elf", elf(here).subarray(0, 12)), "linux")).toBe("ENOEXEC");
  });

  it("leaves a file that cannot be read, a missing file and every other platform to the system", () => {
    expect(programRefusal(path.join(os.tmpdir(), "rdd-no-such-program"), "linux")).toBeUndefined();
    expect(programRefusal(executable("empty", ""), "darwin")).toBeUndefined();
    expect(programRefusal(executable("empty", ""), "win32")).toBeUndefined();
    if (process.getuid?.() !== 0) {
      const unreadable = executable("unreadable", "text");
      chmodSync(unreadable, 0o111);
      expect(programRefusal(unreadable, "linux")).toBeUndefined();
    }
  });

  it("accepts an ELF file by the processor it names, for the two supported ones, and no other", () => {
    expect(programRefusal(executable("x64", elf(0x3e)), "linux", "x64")).toBeUndefined();
    expect(programRefusal(executable("arm64", elf(0xb7)), "linux", "arm64")).toBeUndefined();
    expect(programRefusal(executable("x64", elf(0x3e)), "linux", "arm64")).toBe("ENOEXEC");
    expect(programRefusal(executable("x64", elf(0x3e)), "linux", "ia32")).toBe("ENOEXEC");
  });
});

describe.skipIf(process.platform !== "linux")("what happens when such a file is run (Linux)", () => {
  it("reports a spawn error and never runs the text through a shell, for a bounded command and for the agent start", async () => {
    const marker = path.join(folder(), "ran");
    const file = executable("agent", `touch '${marker}'\n`);
    const bounded = await runAgentCommand(file, [], { cwd: path.dirname(file), timeLimitMs: 2_000, graceMs: 200 });
    expect(bounded).toEqual({ kind: "spawn-error", code: "ENOEXEC" });
    const started = await startAgentProcess(file, [], { cwd: path.dirname(file), argv0: "agent" }).result;
    expect(started).toEqual({ kind: "spawn-error", code: "ENOEXEC" });
    expect(existsSync(marker), "the shell fallback never ran the file").toBe(false);
  });
});
