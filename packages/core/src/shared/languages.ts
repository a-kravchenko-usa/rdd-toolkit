// Story v2/005 (plan §2.3): the closed table that names the language a file is highlighted in, from its name alone. Shared by the server (which
// reports it) and the page (which highlights with it). Anything not in the table is plain text, never refused for that reason (FR-002).

export const LANGUAGES = ["markdown", "json", "javascript", "typescript", "jsx", "tsx", "css", "html", "yaml", "shell", "diff", "plain"] as const;
export type Language = (typeof LANGUAGES)[number];

const BY_EXTENSION: Readonly<Record<string, Language>> = {
  md: "markdown",
  json: "json",
  js: "javascript",
  mjs: "javascript",
  cjs: "javascript",
  jsx: "jsx",
  ts: "typescript",
  mts: "typescript",
  cts: "typescript",
  tsx: "tsx",
  css: "css",
  html: "html",
  htm: "html",
  yml: "yaml",
  yaml: "yaml",
  sh: "shell",
  bash: "shell",
  zsh: "shell",
  diff: "diff",
  patch: "diff",
};

/** The language of a file name (its last path segment): by extension, case-insensitively; `plain` when the table has none. */
export function languageOf(name: string): Language {
  const dot = name.lastIndexOf(".");
  if (dot <= 0) return "plain";
  return BY_EXTENSION[name.slice(dot + 1).toLowerCase()] ?? "plain";
}
