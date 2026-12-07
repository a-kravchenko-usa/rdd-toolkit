import type { ExclusionCategory, ExclusionRule } from "./contract.js";
import { sortFindings } from "./finding.js";
import type { Finding } from "./finding.js";

function matches(rule: ExclusionRule, relative: string): boolean {
  const path = relative.toLowerCase();
  const value = rule.value.toLowerCase();
  const segments = path.split("/");
  const basename = segments[segments.length - 1] ?? "";
  switch (rule.kind) {
    case "segment":
      return segments.includes(value);
    case "basename":
      return basename === value;
    case "basename-prefix":
      return basename.startsWith(value);
    case "suffix":
      return path.endsWith(value);
    case "path-prefix":
      return path.startsWith(value);
  }
}

/**
 * Checks package-relative paths against every exclusion category (FR-009), category by category.
 * A path that matches a rule is reported with its category, so a leak is named by what it is.
 */
export function checkExclusions(paths: readonly string[], categories: readonly ExclusionCategory[]): Finding[] {
  const findings: Finding[] = [];
  for (const relative of paths) {
    for (const category of categories) {
      const rule = category.rules.find((candidate) => matches(candidate, relative));
      if (rule !== undefined) {
        findings.push({ code: `excluded-${category.id}`, path: relative, message: `the path belongs to the excluded category "${category.id}" (${rule.kind} ${JSON.stringify(rule.value)})` });
      }
    }
  }
  return sortFindings(findings);
}
