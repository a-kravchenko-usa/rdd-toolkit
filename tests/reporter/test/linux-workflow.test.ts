import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { findVariant } from "../src/variants.js";

// Story v2.2/004, slice 7 (plan §5, decision D-3, FR-017): the manually dispatched native Linux workflow is checked against what the plan says of it. The file is read as text;
// nothing is run.

const text = readFileSync(path.resolve(import.meta.dirname, "..", "..", "..", ".github", "workflows", "linux.yml"), "utf8");
const code = text.split("\n").filter((line) => !line.trimStart().startsWith("#")).join("\n");

describe("the Linux workflow", () => {
  it("is started by hand only: no push, pull request, schedule or other trigger", () => {
    const on = /^on:\n((?:[ ]{2}.*\n)+)/m.exec(code)?.[1] ?? "";
    expect(on.trim()).toBe("workflow_dispatch:");
    expect(code).not.toMatch(/\b(push|pull_request|pull_request_target|schedule|workflow_run|release|repository_dispatch)\s*:/);
  });

  it("holds read-only permissions, passes no secret and gives no write access to anything", () => {
    expect(/^permissions:\n {2}contents: read\n/m.test(code)).toBe(true);
    expect(code).not.toMatch(/\bsecrets\.|GITHUB_TOKEN|id-token|write\b/i);
    expect(code).toContain("persist-credentials: false");
  });

  it("uses only actions pinned by a full commit hash", () => {
    const uses = [...code.matchAll(/^\s*-?\s*uses:\s*(\S+)/gm)].map((match) => match[1] as string);
    expect(uses.length).toBe(3);
    for (const reference of uses) expect(reference, reference).toMatch(/^actions\/[a-z-]+@[0-9a-f]{40}$/);
  });

  it("has one job on each runner's own kernel, recorded under its own variant, on Node.js 22.12.0", () => {
    expect(code).toMatch(/runner: ubuntu-24\.04\n\s+variant: linux-x64\n\s+architecture: x64/);
    expect(code).toMatch(/runner: ubuntu-24\.04-arm\n\s+variant: linux-arm64-ci\n\s+architecture: arm64/);
    for (const name of ["linux-x64", "linux-arm64-ci"]) expect(findVariant(name)).toMatchObject({ tier: "V3", node: "22.12.0" });
    expect(code).toContain("node-version: 22.12.0");
  });

  it("runs the suites of the Linux scope and the installed-package verification, and uploads their results", () => {
    expect(code).toMatch(/node tests\/reporter\/dist\/linux-container\.js --variant \$\{\{ matrix\.variant \}\} --bundle /);
    expect(code).toMatch(/verify-linux .*--environment debian-12:\$\{\{ matrix\.architecture \}\}:22\.12\.0 --environment ubuntu-24\.04:\$\{\{ matrix\.architecture \}\}:22\.12\.0/);
    expect(code).toMatch(/actions\/upload-artifact@/);
    // It publishes, deploys and pushes nothing.
    expect(code).not.toMatch(/npm publish|docker push|git push|gh release|deploy/i);
  });
});
