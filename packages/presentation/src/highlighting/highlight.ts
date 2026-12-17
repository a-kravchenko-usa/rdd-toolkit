import { css, cssLanguage } from "@codemirror/lang-css";
import { html, htmlLanguage } from "@codemirror/lang-html";
import { javascript, javascriptLanguage } from "@codemirror/lang-javascript";
import { json, jsonLanguage } from "@codemirror/lang-json";
import { markdown, markdownLanguage } from "@codemirror/lang-markdown";
import { yaml, yamlLanguage } from "@codemirror/lang-yaml";
import { StreamLanguage } from "@codemirror/language";
import type { Extension } from "@codemirror/state";
import { diff } from "@codemirror/legacy-modes/mode/diff";
import { shell } from "@codemirror/legacy-modes/mode/shell";
import { classHighlighter, highlightCode } from "@lezer/highlight";
import type { Language } from "../../../core/src/shared/languages.js";

// Story v2/005, plan §2.3 (FR-010, FR-013; AC-011): ONE highlighting facility for the editor and for static code blocks: the same closed set of Lezer
// parsers and the same class names (`tok-*`), whose colors are CSS custom properties that switch with the theme. Highlighting only colors text: it never
// adds, removes or changes a character (the pieces concatenate to the input).

type Parser = typeof markdownLanguage.parser;

const shellLanguage = StreamLanguage.define(shell);
const diffLanguage = StreamLanguage.define(diff);

const PARSERS: Partial<Record<Language, Parser>> = {
  markdown: markdownLanguage.parser,
  json: jsonLanguage.parser,
  javascript: javascriptLanguage.parser,
  typescript: javascriptLanguage.configure({ dialect: "ts" }).parser,
  jsx: javascriptLanguage.configure({ dialect: "jsx" }).parser,
  tsx: javascriptLanguage.configure({ dialect: "ts jsx" }).parser,
  css: cssLanguage.parser,
  html: htmlLanguage.parser,
  yaml: yamlLanguage.parser,
  shell: shellLanguage.parser,
  diff: diffLanguage.parser,
};

/** The language support the editor uses for a language, or `undefined` for plain text. Markdown has no keymap of its own (no list continuation, FR-013). */
export function languageExtension(language: Language): Extension | undefined {
  switch (language) {
    case "markdown":
      return markdown({ addKeymap: false });
    case "json":
      return json();
    case "javascript":
      return javascript();
    case "typescript":
      return javascript({ typescript: true });
    case "jsx":
      return javascript({ jsx: true });
    case "tsx":
      return javascript({ jsx: true, typescript: true });
    case "css":
      return css();
    case "html":
      return html();
    case "yaml":
      return yaml();
    case "shell":
      return shellLanguage;
    case "diff":
      return diffLanguage;
    case "plain":
      return undefined;
  }
}

/** The language a fenced block's info string names (`ts`, `js`, `bash`, …), or `plain`. */
export function languageOfFence(name: string | undefined): Language {
  const word = (name ?? "").trim().toLowerCase().split(/\s+/)[0] ?? "";
  const table: Record<string, Language> = {
    md: "markdown", markdown: "markdown", json: "json", js: "javascript", javascript: "javascript", mjs: "javascript", cjs: "javascript", jsx: "jsx",
    ts: "typescript", typescript: "typescript", tsx: "tsx", css: "css", html: "html", yaml: "yaml", yml: "yaml", sh: "shell", bash: "shell", shell: "shell", zsh: "shell", diff: "diff", patch: "diff",
  };
  return table[word] ?? "plain";
}

export interface HighlightedPiece {
  readonly text: string;
  /** The `tok-*` class names, or an empty string for plain text. */
  readonly cls: string;
}

/** The text of `code` as lines of pieces. The pieces of all lines, joined by newlines, are exactly `code`. */
export function highlightLines(code: string, language: Language): HighlightedPiece[][] {
  const parser = PARSERS[language];
  if (parser === undefined) return code.split("\n").map((line) => [{ text: line, cls: "" }]);
  const lines: HighlightedPiece[][] = [];
  let current: HighlightedPiece[] = [];
  highlightCode(
    code,
    parser.parse(code),
    classHighlighter,
    (text, cls) => void current.push({ text, cls }),
    () => {
      lines.push(current);
      current = [];
    },
  );
  lines.push(current);
  return lines;
}
