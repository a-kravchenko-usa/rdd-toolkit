import { createHash } from "node:crypto";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { checkoutDir } from "./support/checkout.js";
import { archiveOf, codesOf, replaceSpec, validSpecs, verifyArchive, withoutSpec } from "./support/fixture.js";

/**
 * SC-006 (Story 009, plan section 7.3): a candidate whose packaged documentation or methodology contradicts the
 * reviewed contract is refused by name; the valid candidate passes; Story 008's evidence stays unchanged.
 */

const DOC = "docs/preparing-an-existing-project.md";
const EVIDENCE = path.join(checkoutDir, "knowledge", "ongoing", "v1", "stories", "008-cli-distribution", "evidence");

function listing(root: string): string[] {
  if (!existsSync(root)) return [];
  return readdirSync(root, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) => path.join(entry.parentPath, entry.name))
    .sort()
    .map((file) => `${path.relative(root, file)} ${createHash("sha256").update(readFileSync(file)).digest("hex")}`);
}

describe("SC-006: a candidate that contradicts the documentation or methodology contract is refused by name", () => {
  const before = listing(EVIDENCE);
  const docBytes = (specs: ReturnType<typeof validSpecs>): Buffer => Buffer.from(specs.find((spec) => spec.path === `package/${DOC}`)?.content ?? "");

  it("passes the unmodified candidate, whose packaged procedure is the repository's canonical file byte for byte", () => {
    const specs = validSpecs();
    expect(docBytes(specs).equals(readFileSync(path.join(checkoutDir, DOC)))).toBe(true);
    const report = verifyArchive(archiveOf(specs));
    expect(report.steps.flatMap((step) => step.findings)).toEqual([]);
  });

  it("(a) refuses a packaged procedure that differs from its source by one byte, naming the file", () => {
    const specs = validSpecs();
    const changed = replaceSpec(specs, DOC, { content: Buffer.concat([docBytes(specs), Buffer.from("x")]) });
    const report = verifyArchive(archiveOf(changed));
    expect(codesOf(report, "inventory")).toEqual(["governed-content"]);
    expect(report.steps.find((step) => step.id === "inventory")?.findings.map((finding) => finding.path)).toEqual([DOC]);
    expect(report.steps.some((step) => step.status === "failed")).toBe(true);
  });

  it("(b) refuses a candidate without the packaged procedure", () => {
    const report = verifyArchive(archiveOf(withoutSpec(validSpecs(), DOC)));
    expect(codesOf(report, "inventory")).toEqual(["missing"]);
    expect(report.steps.find((step) => step.id === "inventory")?.findings.map((finding) => finding.path)).toEqual([DOC]);
  });

  it("(c) refuses an undeclared extra entry under docs", () => {
    const report = verifyArchive(archiveOf([...validSpecs(), { path: "package/docs/extra.md", content: "an undeclared file\n" }]));
    expect(codesOf(report, "inventory")).toEqual(["unexpected"]);
    expect(report.steps.find((step) => step.id === "inventory")?.findings.map((finding) => finding.path)).toEqual(["docs/extra.md"]);
  });

  it("(d) refuses a methodology manifest that says 2.0.0 while the resources are those of 2.2.0", () => {
    const specs = validSpecs();
    const manifestPath = "lib/methodology/manifest.json";
    const original = specs.find((spec) => spec.path === `package/${manifestPath}`);
    const text = Buffer.from(original?.content ?? "").toString("utf8");
    expect(text).toContain('"methodologyVersion": "2.2.0"');
    const report = verifyArchive(archiveOf(replaceSpec(specs, manifestPath, { content: text.replace('"methodologyVersion": "2.2.0"', '"methodologyVersion": "2.0.0"') })));
    const failed = report.steps.filter((step) => step.findings.length > 0);
    expect(failed.length).toBeGreaterThan(0);
    expect(failed.flatMap((step) => step.findings.map((finding) => finding.path ?? "")).some((p) => p.includes("manifest.json"))).toBe(true);
  });

  it("leaves Story 008's evidence directory byte for byte unchanged", () => {
    expect(before.length).toBeGreaterThan(0);
    expect(listing(EVIDENCE)).toEqual(before);
  });
});
