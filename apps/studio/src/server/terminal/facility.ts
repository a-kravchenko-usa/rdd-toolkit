import { loadPty } from "./pty.js";
import type { PtySpawn } from "./pty.js";

// Story v2/004, plan §4.1 (FR-023, NFR-5): whether this machine can provide terminals. The native component ships for macOS arm64 only;
// anything else, or a component that is missing, cannot be loaded or is not permitted to run, is reported as a reason class and Studio
// still starts, serves and shuts down as before. No message carries a path or a stack.

export type UnavailableReason = "platform" | "missing" | "not-permitted" | "failed";

export type Facility = { readonly available: true; readonly spawn: PtySpawn } | { readonly available: false; readonly reason: UnavailableReason };

/** The class of an error thrown while loading the native component. */
export function classifyLoadFailure(error: unknown): UnavailableReason {
  const code = (error as NodeJS.ErrnoException | undefined)?.code;
  const message = error instanceof Error ? error.message : "";
  if (code === "ERR_MODULE_NOT_FOUND" || code === "MODULE_NOT_FOUND") return /Failed to load native module/i.test(message) ? classifyNative(message) : "missing";
  return classifyNative(message);
}

function classifyNative(message: string): UnavailableReason {
  if (/EACCES|EPERM|not permitted|permission denied|code signature|quarantin|killed/i.test(message)) return "not-permitted";
  if (/no such file|ENOENT|cannot find|Failed to load native module|not found/i.test(message)) return "missing";
  return "failed";
}

/** Loads the terminal facility. Refuses before loading anything on a platform other than macOS arm64. */
export async function loadFacility(platform: string = process.platform, arch: string = process.arch): Promise<Facility> {
  if (platform !== "darwin" || arch !== "arm64") return { available: false, reason: "platform" };
  try {
    return { available: true, spawn: await loadPty() };
  } catch (error) {
    return { available: false, reason: classifyLoadFailure(error) };
  }
}
