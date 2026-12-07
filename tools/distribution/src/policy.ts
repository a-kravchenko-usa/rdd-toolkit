import type { PolicyEntry } from "./contract.js";
import { sortFindings } from "./finding.js";
import type { Finding } from "./finding.js";
import { packageRelative } from "./inventory.js";
import type { ArchiveEntry } from "./tar.js";

type Json = Record<string, unknown>;

const DEPENDENCY_FIELDS = ["dependencies", "peerDependencies", "optionalDependencies", "devDependencies"] as const;
const BUNDLED_FIELDS = ["bundledDependencies", "bundleDependencies"] as const;
const NATIVE_SUFFIXES = [".node", ".so", ".dylib", ".dll", ".a", ".o", ".exe", ".wasm"];
const PLATFORM_SEGMENTS = ["darwin", "linux", "win32", "windows", "x64", "x86", "arm64", "arm", "ia32", "prebuilds", "musl", "glibc"];

function asObject(value: unknown): Json | undefined {
  return typeof value === "object" && value !== null && !Array.isArray(value) ? (value as Json) : undefined;
}

/** Whether the bytes start with an executable or library header (ELF, Mach-O, PE). */
export function looksNative(bytes: Buffer): boolean {
  if (bytes.length >= 4) {
    const head = bytes.readUInt32BE(0);
    if (head === 0x7f454c46) return true; // ELF
    if ([0xfeedface, 0xfeedfacf, 0xcefaedfe, 0xcffaedfe, 0xcafebabe].includes(head)) return true; // Mach-O, universal
  }
  if (bytes.length >= 0x40 && bytes[0] === 0x4d && bytes[1] === 0x5a) {
    const offset = bytes.readUInt32LE(0x3c);
    if (offset + 4 <= bytes.length && bytes.subarray(offset, offset + 4).equals(Buffer.from("PE\0\0", "latin1"))) return true;
  }
  return false;
}

/**
 * The named policies of FR-023 (plan §4.4), each of which fails until `policy.json` lists the
 * token explicitly: a runtime dependency, a native module, a platform-specific artifact and an
 * install-time script. `packageJson` is the parsed package metadata, when it parsed.
 */
export function checkPolicies(entries: readonly ArchiveEntry[], packageJson: unknown, policies: readonly PolicyEntry[]): Finding[] {
  const findings: Finding[] = [];
  const allowed = (id: string): readonly string[] => policies.find((policy) => policy.id === id)?.allow ?? [];
  const add = (id: string, token: string, path: string | undefined, message: string): void => {
    if (!allowed(id).includes(token)) findings.push({ code: `policy-${id}`, ...(path === undefined ? {} : { path }), message });
  };
  const pkg = asObject(packageJson);

  if (pkg !== undefined) {
    for (const field of DEPENDENCY_FIELDS) {
      const block = asObject(pkg[field]);
      for (const name of Object.keys(block ?? {})) add("no-runtime-dependencies", name, "package.json", `declares the dependency "${name}" in ${field}`);
      if (block === undefined && field in pkg) add("no-runtime-dependencies", field, "package.json", `declares ${field}, which is not an object`);
    }
    for (const field of BUNDLED_FIELDS) {
      if (field in pkg) add("no-runtime-dependencies", field, "package.json", `declares ${field}`);
    }
    for (const field of ["os", "cpu", "libc"]) {
      if (field in pkg) add("no-platform-specific-artifacts", field, "package.json", `declares the platform restriction "${field}"`);
    }
    if ("gypfile" in pkg) add("no-native-modules", "gypfile", "package.json", 'declares "gypfile"');
    const scripts = asObject(pkg["scripts"]);
    if (scripts !== undefined) {
      for (const name of Object.keys(scripts)) add("no-install-scripts", name, "package.json", `declares the script "${name}"`);
    } else if ("scripts" in pkg) {
      add("no-install-scripts", "scripts", "package.json", 'declares "scripts", which is not an object');
    }
  }

  for (const entry of entries) {
    const relative = packageRelative(entry.path);
    const lower = relative.toLowerCase();
    const basename = lower.split("/").pop() ?? "";
    if (NATIVE_SUFFIXES.some((suffix) => lower.endsWith(suffix)) || basename === "binding.gyp") {
      add("no-native-modules", relative, relative, "the entry is a native or binary artifact by its name");
    } else if (looksNative(entry.content)) {
      add("no-native-modules", relative, relative, "the entry's content is an executable or library binary");
    }
    const segments = lower.split("/");
    const stems = segments.map((segment, index) => (index === segments.length - 1 ? segment.replace(/\.[^.]*$/, "") : segment));
    if (stems.some((stem) => PLATFORM_SEGMENTS.includes(stem))) {
      add("no-platform-specific-artifacts", relative, relative, "the path names a platform or architecture");
    }
  }
  return sortFindings(findings);
}
