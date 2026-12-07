import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import os from "node:os";

/** Facts read from the system and from the processes themselves, never typed in (plan §4.7, C-10). */
export interface PlatformEvidence {
  readonly os: string;
  readonly osRelease: string;
  readonly kernel: string;
  readonly architecture: string;
  readonly node: { readonly version: string; readonly arch: string; readonly v8: string; readonly executable: string };
  readonly npm: string | null;
}

function capture(command: string, args: string[]): string | null {
  const result = spawnSync(command, args, { encoding: "utf8", timeout: 20_000 });
  return result.status === 0 ? result.stdout.trim() : null;
}

/** The evidence for a Node executable (default: this one) and, when given, the npm that installs. */
export function platformEvidence(node: string = process.execPath, npmCommand?: string): PlatformEvidence {
  const probe = capture(node, ["-p", "JSON.stringify([process.version, process.arch, process.versions.v8])"]);
  const [version, arch, v8] = probe === null ? ["unknown", "unknown", "unknown"] : (JSON.parse(probe) as [string, string, string]);
  let osRelease: string;
  if (process.platform === "darwin") {
    const parts = ["-productName", "-productVersion", "-buildVersion"].map((flag) => capture("sw_vers", [flag]) ?? "unknown");
    osRelease = parts.join(" ");
  } else {
    try {
      osRelease = readFileSync("/etc/os-release", "utf8").split("\n").filter((line) => /^(PRETTY_NAME|VERSION_ID)=/.test(line)).join("; ");
    } catch {
      osRelease = "unknown";
    }
  }
  return {
    os: process.platform,
    osRelease,
    kernel: capture("uname", ["-r"]) ?? os.release(),
    architecture: capture("uname", ["-m"]) ?? os.arch(),
    node: { version, arch, v8, executable: node },
    npm: npmCommand === undefined ? null : capture(npmCommand, ["--version"]),
  };
}
