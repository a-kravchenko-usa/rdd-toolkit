import { describe, expect, it } from "vitest";
import { classifyLoadFailure, hasNativeComponent, loadFacility } from "../src/server/terminal/facility.js";

// Story v2/004, slice 2 (FR-023, AC-025 part): the terminal facility reports why it is unavailable as a reason class, naming no path
// and no stack, and refuses before loading anything on a platform where the native component is not shipped.

describe("the facility", () => {
  it("is unavailable for a platform or architecture the native component is not shipped for, without loading anything", async () => {
    // Story v2.2/004: Linux x64 and arm64 have a native component now; an unlisted processor or platform has none.
    for (const [platform, arch] of [["linux", "ia32"], ["linux", "arm"], ["linux", "riscv64"], ["darwin", "x64"], ["win32", "x64"], ["freebsd", "x64"]] as const) {
      expect(await loadFacility(platform, arch)).toEqual({ available: false, reason: "platform" });
    }
  });

  it("classifies a failure to load the native component", () => {
    expect(classifyLoadFailure(Object.assign(new Error("Cannot find package 'node-pty'"), { code: "ERR_MODULE_NOT_FOUND" }))).toBe("missing");
    expect(classifyLoadFailure(Object.assign(new Error("Cannot find module"), { code: "MODULE_NOT_FOUND" }))).toBe("missing");
    expect(classifyLoadFailure(new Error("Failed to load native module: pty.node, checked: ..."))).toBe("missing");
    expect(classifyLoadFailure(new Error("dlopen(/x/pty.node): code signature invalid, operation not permitted"))).toBe("not-permitted");
    expect(classifyLoadFailure(new Error("EACCES: permission denied"))).toBe("not-permitted");
    expect(classifyLoadFailure(new Error("something unexpected"))).toBe("failed");
    expect(classifyLoadFailure("odd")).toBe("failed");
  });

  it("has a native component for macOS arm64 and for Linux x64 and arm64, and for nothing else", () => {
    const shipped = [["darwin", "arm64"], ["linux", "x64"], ["linux", "arm64"]];
    for (const platform of ["darwin", "linux", "win32", "freebsd"]) for (const arch of ["arm64", "x64", "ia32", "arm"]) expect(hasNativeComponent(platform, arch), `${platform} ${arch}`).toBe(shipped.some(([p, a]) => p === platform && a === arch));
  });

  it("loads on this machine (macOS arm64, Linux x64 or arm64) and offers a spawn function", async () => {
    const facility = await loadFacility();
    expect(facility.available).toBe(true);
  });
});
