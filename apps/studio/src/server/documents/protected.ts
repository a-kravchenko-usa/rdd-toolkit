import { TOOLKIT_STATE_DIRECTORY, isDocumentTemporaryName } from "@rdd-toolkit/core";

// Story v2/005, FR-006 (decision OQ-4, D-4): the ONE declaration of the closed list of protected names, the rule that applies it, and nothing else.
// The tests, the page's fixed words and the package disclosure read THIS declaration; it is changed only by a Product Owner decision.
//
// It is a NAME-BASED guard against accidental exposure, NOT secret detection: Studio scans no content and claims nowhere that it finds secrets or
// that a file it shows is free of them. A path is protected when ANY component of its project-relative path matches a rule; matching ignores letter
// case and is decided on the NAME ALONE, so the classification is the same whether or not anything exists at the path (no existence oracle, BR-8).
// The version-control names appear here only to REFUSE them: Studio does not detect, read or depend on any version control (the constitution's Global Project Invariants).

/** One rule of FR-006: its number in the specification, what it protects, and the names it matches (lowercase). */
export interface ProtectedRule {
  readonly rule: number;
  readonly what: string;
  /** Names equal to one of these. */
  readonly equals: readonly string[];
  /** Names beginning with one of these. */
  readonly prefixes: readonly string[];
  /** Names ending with one of these. */
  readonly suffixes: readonly string[];
}

export const PROTECTED_RULES: readonly ProtectedRule[] = [
  { rule: 1, what: "environment files (.env and .env.*, including .env.example: the rule reads names, never contents)", equals: [".env"], prefixes: [".env."], suffixes: [] },
  {
    rule: 2,
    what: "private-key and key-store files",
    equals: [],
    prefixes: ["id_rsa", "id_dsa", "id_ecdsa", "id_ed25519"],
    suffixes: [".pem", ".key", ".p12", ".pfx", ".jks", ".keystore", ".p8", ".ppk"],
  },
  { rule: 3, what: "credential files", equals: [".npmrc", ".netrc", ".pypirc", ".git-credentials", ".htpasswd"], prefixes: [], suffixes: [] },
  { rule: 4, what: "credential directories and everything beneath them", equals: [".ssh", ".aws", ".gnupg"], prefixes: [], suffixes: [] },
  { rule: 5, what: "the Toolkit's own directory and everything beneath it", equals: [TOOLKIT_STATE_DIRECTORY], prefixes: [], suffixes: [] },
  { rule: 6, what: "version-control metadata and everything beneath it", equals: [".git", ".hg", ".svn", ".bzr"], prefixes: [], suffixes: [] },
];

/** Whether one path component matches a rule (letter case ignored). */
export function isProtectedName(name: string): boolean {
  const lower = name.toLowerCase();
  return PROTECTED_RULES.some((rule) => rule.equals.includes(lower) || rule.prefixes.some((prefix) => lower.startsWith(prefix)) || rule.suffixes.some((suffix) => lower.endsWith(suffix)));
}

/**
 * Whether a path (its segments) is protected: any component matches a rule, or its last component is a save temporary's name (plan SG-2: a
 * leftover holds text that was being saved and is never content). Decided before any filesystem access.
 */
export function isProtected(segments: readonly string[]): boolean {
  if (segments.some(isProtectedName)) return true;
  const last = segments[segments.length - 1];
  return last !== undefined && isDocumentTemporaryName(last);
}
