// The real `CHANGELOG.md` keeps the form of Story v3.1/006, FR-002 (GT-1). It requires no entry and no finished version: what stops a
// publication is the check of the builds, not this guard.
import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { repositoryRoot } from "../src/root.js";
import { packageProblems } from "../src/safety.js";
import { readTarball } from "../src/tar.js";
import { goodEntries, makeTarball } from "./support/tar.js";

const GROUPS = ["After updating", "New", "Changed", "Fixed"];
const VERSION_HEADING = /^## (\d+)\.(\d+)\.(\d+) \((\d{4}-\d{2}-\d{2})\)$/;

const isDate = (text: string): boolean => {
  const parsed = new Date(`${text}T00:00:00Z`);
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().startsWith(text);
};

/** Every way a changelog departs from the form; empty when it keeps it. */
function formProblems(text: string): string[] {
  const problems: string[] = [];
  const lines = text.split("\n");
  if (lines[0] !== "# Changelog") problems.push("the file does not begin with the title");
  for (const [, target] of text.matchAll(/\]\(([^)]*)\)/g)) if (!target!.startsWith("https://")) problems.push(`a link that is not a complete https address: ${target!}`);
  if (/http:\/\/|^\s*\[[^\]]+\]:\s/m.test(text)) problems.push("a plain http address or a reference link");

  const sections: { heading: string; body: string[] }[] = [];
  const introduction: string[] = [];
  for (const line of lines.slice(1)) {
    if (line.startsWith("## ")) sections.push({ heading: line, body: [] });
    else (sections.at(-1)?.body ?? introduction).push(line);
  }
  if (!introduction.some((line) => line.trim() !== "")) problems.push("no introduction");
  if (sections[0]?.heading !== "## Unreleased") problems.push('"Unreleased" does not come first');
  if (sections.filter((section) => section.heading === "## Unreleased").length !== 1) problems.push('"Unreleased" is not there exactly once');

  let previous: number[] | undefined;
  for (const { heading, body } of sections) {
    if (heading !== "## Unreleased") {
      const match = VERSION_HEADING.exec(heading);
      if (!match || !isDate(match[4]!)) {
        problems.push(`${heading}: not a version with its date`);
        continue;
      }
      const version = [Number(match[1]), Number(match[2]), Number(match[3])];
      const before = previous;
      const differs = before?.findIndex((part, index) => part !== version[index]) ?? -1;
      if (before && (differs < 0 || before[differs]! < version[differs]!)) problems.push(`${heading}: versions are not newest first`);
      previous = version;
    }
    const groups: { name: string; lines: string[] }[] = [];
    for (const line of body) {
      if (line.startsWith("### ")) groups.push({ name: line.slice(4), lines: [] });
      else groups.at(-1)?.lines.push(line);
    }
    const order = groups.map((group) => GROUPS.indexOf(group.name));
    if (order.some((index) => index < 0) || order.some((index, at) => at > 0 && index <= order[at - 1]!)) problems.push(`${heading}: groups are not the four names in their order`);
    for (const [at, group] of groups.entries()) {
      let entryLines = 0;
      let entries = 0;
      let closed = false;
      for (const line of group.lines) {
        if (line.trim() === "") {
          entryLines = 0;
          continue;
        }
        if (line.startsWith("- ")) {
          if (closed) problems.push(`${heading}, ${group.name}: an entry after the closing text`);
          entries++;
          entryLines = 1;
        } else if (/^\s/.test(line) && entryLines > 0) {
          if (++entryLines > 2) problems.push(`${heading}, ${group.name}: an entry of more than two lines`);
        } else if (at === groups.length - 1 && entries > 0 && entryLines === 0) closed = true;
        else problems.push(`${heading}, ${group.name}: text that is not a list item`);
      }
      if (entries === 0) problems.push(`${heading}: the group ${group.name} has no entry`);
    }
  }
  return problems;
}

const GOOD = "# Changelog\n\nIntro.\n\n## Unreleased\n\n## 3.1.0 (2026-12-30)\n\nOne sentence.\n\n### After updating\n\n- Run it.\n\n### New\n\n- A thing\n  in two lines.\n\nA closing [note](https://example.test/).\n\n## 3.0.0 (2026-12-22)\n\n### New\n\n- First.\n";

describe("the form of CHANGELOG.md (FR-001 to FR-003, BR-4, AC-001)", () => {
  it("holds for the real file", () => {
    expect(formProblems(readFileSync(path.join(repositoryRoot, "CHANGELOG.md"), "utf8"))).toEqual([]);
  });

  it("accepts a file of the form, with and without entries waiting", () => {
    expect(formProblems(GOOD)).toEqual([]);
    expect(formProblems(GOOD.replace("## Unreleased\n", "## Unreleased\n\n### Fixed\n\n- Waiting.\n"))).toEqual([]);
  });

  it.each<[string, string, string]>([
    ["Unreleased missing", "## Unreleased\n\n", ""],
    ["a version without its date", "## 3.1.0 (2026-12-30)", "## 3.1.0"],
    ["a date that does not exist", "2026-12-30", "2026-02-30"],
    ["versions out of order", "## 3.0.0", "## 3.2.0"],
    ["groups out of order", "### After updating", "### Fixed"],
    ["an unknown group", "### After updating", "### Removed"],
    ["a group without an entry", "- Run it.\n", ""],
    ["an entry of three lines", "  in two lines.", "  in two\n  and three lines."],
    ["a relative link", "https://example.test/", "docs/page.md"],
    ["an insecure link", "https://example.test/", "http://example.test/"],
  ])("refuses %s", (_name, from, to) => {
    expect(GOOD).toContain(from);
    expect(formProblems(GOOD.replace(from, to))).not.toEqual([]);
  });
});

describe("the changelog in the Documentation archive (Story v3.1/006, FR-015, NFR-4)", () => {
  const problems = (data: string): string[] =>
    packageProblems("documentation.tgz", readTarball(makeTarball(goodEntries([{ path: "package/CHANGELOG.md", data }]))), { name: "@rdd-toolkit/public-documentation", version: "1.0.0", kind: "documentation" });

  it("is an allowed file, and the real one holds nothing private", () => {
    expect(problems(readFileSync(path.join(repositoryRoot, "CHANGELOG.md"), "utf8"))).toEqual([]);
  });

  it.each<[string, string, RegExp]>([
    ["an e-mail address", "- Write to someone@example.test.\n", /contains an e-mail address/],
    ["a local path", `- Fixed \`${["", "Users", "someone", "project"].join("/")}\`.\n`, /contains an absolute local path/],
  ])("is refused with %s", (_name, data, message) => {
    expect(problems(data).join("\n")).toMatch(message);
  });
});
