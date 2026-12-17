// The schema checks S-01 to S-06 of Documentation format version 1 (FORMAT.md; Story v3/004, PL-9). They run before
// the content rules, which run only on well-formed data. Pure: no `node:` module.
import type { DocumentationInput, Problem } from "./validate.js";

export const slugPattern = /^[a-z0-9]+(-[a-z0-9]+)*$/;
const FILE = "documentation.json";

type Report = (rule: string, path: string, message: string) => void;

const isObject = (value: unknown): value is Record<string, unknown> => typeof value === "object" && value !== null && !Array.isArray(value);

function field(object: Record<string, unknown>, key: string, type: "string" | "boolean" | "number" | "object" | "array", at: string, report: Report, optional = false): boolean {
  const value = object[key];
  const path = at ? `${at}.${key}` : key;
  if (value === undefined) {
    if (!optional) report("S-02", path, `${path} is missing`);
    return false;
  }
  const ok = type === "array" ? Array.isArray(value) : type === "object" ? isObject(value) : typeof value === type;
  if (!ok) report("S-01", path, `${path} must be ${type === "array" || type === "object" ? `an ${type}` : `a ${type}`}`);
  return ok;
}

function checkEntry(entry: unknown, at: string, report: Report, mustBeSection: boolean): void {
  if (!isObject(entry)) {
    report("S-01", at, `${at} must be an object`);
    return;
  }
  if (!field(entry, "kind", "string", at, report)) return;
  const kind = entry["kind"];
  if (kind !== "page" && kind !== "section") {
    report("S-03", `${at}.kind`, `${at}.kind "${String(kind)}" is not "page" or "section"`);
    return;
  }
  if (mustBeSection && kind !== "section") {
    report("S-03", `${at}.kind`, `${at}.kind "${kind}": a navigation group must be a section`);
    return;
  }
  if (field(entry, "slug", "string", at, report) && !slugPattern.test(entry["slug"] as string)) {
    report("S-04", `${at}.slug`, `${at}.slug "${entry["slug"] as string}" does not match [a-z0-9]+(-[a-z0-9]+)*`);
  }
  field(entry, "title", "string", at, report);
  field(entry, "description", "string", at, report);
  if (kind === "page") {
    field(entry, "written", "boolean", at, report);
    field(entry, "status", "string", at, report, true);
    return;
  }
  if (field(entry, "overview", "object", at, report, true)) {
    const overview = entry["overview"] as Record<string, unknown>;
    field(overview, "title", "string", `${at}.overview`, report);
    field(overview, "written", "boolean", `${at}.overview`, report);
    field(overview, "status", "string", `${at}.overview`, report, true);
  }
  if (field(entry, "children", "array", at, report)) {
    (entry["children"] as unknown[]).forEach((child, index) => checkEntry(child, `${at}.children[${index}]`, report, false));
  }
}

const insideContent = (path: string): boolean => path.startsWith("content/") && path.endsWith(".md") && !path.split("/").includes("..") && !path.includes("\\");

/** The schema problems of an input, in document order; empty when the data is well formed. */
export function checkSchema(input: DocumentationInput): Problem[] {
  const problems: Problem[] = [];
  const report: Report = (rule, _path, message) => {
    problems.push({ rule, file: FILE, message });
  };
  const documentation = input.documentation;
  if (!isObject(documentation)) return [{ rule: "S-01", file: FILE, message: "the navigation data must be a JSON object" }];
  if (field(documentation, "formatVersion", "number", "", report) && documentation["formatVersion"] !== 1) {
    report("S-06", "formatVersion", `formatVersion ${String(documentation["formatVersion"])} is not 1; this validator reads format version 1 only`);
  }
  field(documentation, "methodologyVersion", "string", "", report);
  if (field(documentation, "navigation", "object", "", report)) {
    const navigation = documentation["navigation"] as Record<string, unknown>;
    field(navigation, "siteName", "string", "navigation", report);
    if (field(navigation, "home", "object", "navigation", report)) {
      const home = navigation["home"] as Record<string, unknown>;
      field(home, "title", "string", "navigation.home", report);
      field(home, "description", "string", "navigation.home", report);
      if (field(home, "readers", "array", "navigation.home", report)) {
        (home["readers"] as unknown[]).forEach((reader, index) => {
          const at = `navigation.home.readers[${index}]`;
          if (!isObject(reader)) report("S-01", at, `${at} must be an object`);
          else for (const key of ["who", "what", "href"]) field(reader, key, "string", at, report);
        });
      }
    }
    if (field(navigation, "groups", "array", "navigation", report)) {
      (navigation["groups"] as unknown[]).forEach((group, index) => checkEntry(group, `navigation.groups[${index}]`, report, true));
    }
  }
  if (field(documentation, "files", "array", "", report)) {
    (documentation["files"] as unknown[]).forEach((entry, index) => {
      const at = `files[${index}]`;
      if (!isObject(entry)) {
        report("S-01", at, `${at} must be an object`);
        return;
      }
      if (field(entry, "path", "string", at, report) && !insideContent(entry["path"] as string)) {
        report("S-05", `${at}.path`, `${at}.path "${entry["path"] as string}" is not a Markdown file under content/`);
      }
      field(entry, "page", "string", at, report);
    });
  }
  for (const path of Object.keys(input.files).sort()) {
    if (!insideContent(path)) problems.push({ rule: "S-05", file: path, message: "a content file must be a Markdown file under content/" });
  }
  for (const path of [...input.media].sort()) {
    if (!path.startsWith("media/") || path.split("/").includes("..")) problems.push({ rule: "S-05", file: path, message: "a media file must be under media/" });
  }
  return problems;
}
