// The compatibility gate of Story v3/005 needs a temporary Git repository: a complex infrastructure test (tests/complex-tests.json).
import { describe, expect, it } from "vitest";
import { compatibilityProblems, toolSourcesDigest } from "../src/compatibility.js";
import { FixtureRepo } from "./support/repo.js";

describe("the compatibility gate (D-3, plan §6.4)", () => {
  it("binds a record to the tool's sources at the revision, and refuses one of another tool", () => {
    const repo = new FixtureRepo();
    try {
      repo.write("tools/presentation/src/a.ts", "export const a = 1;\n");
      const digest = toolSourcesDigest(repo.root, null);
      repo.write("records/run.md", `# Runs\n\n## The run\n\n- **Result:** compatible\n- **Tool sources:** ${digest}\n`);
      const commit = repo.commit("a record");
      expect(toolSourcesDigest(repo.root, commit)).toBe(digest);
      expect(compatibilityProblems(repo.root, commit, "records/run.md#the-run")).toEqual([]);
      repo.write("tools/presentation/src/a.ts", "export const a = 2;\n");
      const later = repo.commit("another tool");
      expect(compatibilityProblems(repo.root, later, "records/run.md#the-run").join("\n")).toMatch(/so the record was made with another tool/);
      expect(compatibilityProblems(repo.root, later, undefined)).toEqual(["--compatibility is required: this release is the first to hold the presentation artifact (D-3)"]);
      expect(compatibilityProblems(repo.root, later, "records/run.md").join("\n")).toMatch(/is not <path>#<anchor>/);
    } finally {
      repo.cleanup();
    }
  });
});
