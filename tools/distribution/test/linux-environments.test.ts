import { describe, expect, it } from "vitest";
import { DOCKERFILE, allEnvironments, environmentId, imageTag, labelOf, parseEnvironment, platformOf, tierFor } from "../src/linux-environments.js";

// Story v2.2/004, slice 6 (plan §5, D-1, FR-015, FR-016, FR-017, AC-015, AC-016): the Linux environments of the installed-package verification and the tier of each.

describe("the environments of the plan", () => {
  it("are the twelve of two distributions, two processors and three Node.js versions, each with its own image", () => {
    const all = allEnvironments();
    expect(all).toHaveLength(12);
    expect(new Set(all.map(environmentId)).size).toBe(12);
    expect(new Set(all.map(imageTag)).size).toBe(12);
    expect(all.map((environment) => environment.distribution).filter((value) => value === "debian-12")).toHaveLength(6);
    expect([...new Set(all.map((environment) => environment.node))]).toEqual(["20.19.0", "22.12.0", "24.22.2"]);
    expect(labelOf("ubuntu-24.04")).toBe("Ubuntu 24.04");
    expect(platformOf("arm64")).toBe("linux/arm64");
    expect(platformOf("x64")).toBe("linux/amd64");
  });

  it("are written as distribution:processor:node and refused when anything is unknown", () => {
    expect(parseEnvironment("ubuntu-24.04:x64:20.19.0")).toEqual({ distribution: "ubuntu-24.04", architecture: "x64", node: "20.19.0" });
    for (const bad of ["fedora-40:arm64:22.12.0", "debian-12:ia32:22.12.0", "debian-12:arm64:22", "debian-12:arm64", "debian-12:arm64:22.12.0:extra", ""]) expect(() => parseEnvironment(bad), bad).toThrow();
  });
});

describe("the tier is what the machine shows and never more (FR-017)", () => {
  it("is V1 for arm64 on a Mac's Docker VM, V2 for x64 there (emulated), V3 only where the host is Linux of the same processor, and none for any other pairing", () => {
    const mac = { platform: "darwin", arch: "arm64" };
    expect(tierFor("arm64", mac)).toBe("V1");
    expect(tierFor("x64", mac)).toBe("V2");
    expect(tierFor("x64", { platform: "linux", arch: "x64" })).toBe("V3");
    expect(tierFor("arm64", { platform: "linux", arch: "arm64" })).toBe("V3");
    expect(tierFor("x64", { platform: "linux", arch: "arm64" }), "x64 on an arm64 Linux machine is emulated").toBe("V2");
    expect(tierFor("arm64", { platform: "linux", arch: "x64" }), "arm64 on an x64 Linux machine is emulated and has no tier").toBeUndefined();
    expect(tierFor("x64", { platform: "darwin", arch: "x64" }), "x64 on a Mac with an Intel processor is not a Linux kernel").toBeUndefined();
  });
});

describe("the image has what a stock server has, a normal user and no compiler (NFR-5)", () => {
  it("adds Git and ps to the stock distribution, copies the Node.js of the official image, runs as a user that is not root, and names no compiler", () => {
    expect(DOCKERFILE).toMatch(/apt-get install -y --no-install-recommends git procps ca-certificates/);
    expect(DOCKERFILE).toMatch(/COPY --from=node \/usr\/local\/bin\/node/);
    expect(DOCKERFILE).toMatch(/useradd -m -u 1001/);
    expect(DOCKERFILE).toMatch(/\nUSER rdd\n$/);
    expect(DOCKERFILE).not.toMatch(/build-essential|\bgcc\b|\bg\+\+\b|\bmake\b|python3|node-gyp/);
  });
});
