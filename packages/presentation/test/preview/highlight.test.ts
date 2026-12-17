import { describe, expect, it } from "vitest";
import { highlightLines, languageOfFence } from "../../src/highlighting/highlight.js";
import { LANGUAGES } from "@rdd-toolkit/presentation/source";

// Story v2/005, slice 6 (FR-010; AC-011): one highlighting facility that only colors text.

const SAMPLES: Record<string, string> = {
  markdown: "# Title\n\n- item *em* `code`\n",
  json: '{"a": [1, true, null, "s"]}\n',
  javascript: "const f = (x) => x + 1; // comment\n",
  typescript: "interface A { b: string }\nconst c: A = { b: 'x' };\n",
  jsx: "const e = <div className=\"a\">hi</div>;\n",
  tsx: "const e: JSX.Element = <div>{x as string}</div>;\n",
  css: "a { color: red; }\n/* c */\n",
  html: '<div class="a">text</div>\n',
  yaml: "a: 1\nb:\n  - x\n",
  shell: "echo \"hi\" | grep h # c\n",
  diff: "--- a\n+++ b\n@@ -1 +1 @@\n-old\n+new\n",
  plain: "just some text\nwith lines",
};

describe("highlightLines", () => {
  it("never adds, removes or changes a character, for every language of the closed table and for text with trailing newlines, tabs and empty lines", () => {
    for (const language of LANGUAGES) {
      for (const code of [SAMPLES[language] ?? "", "", "\n", "a\n\n\tb  \n", "no newline"]) {
        const lines = highlightLines(code, language);
        expect(lines.map((line) => line.map((piece) => piece.text).join("")).join("\n"), `${language}: ${JSON.stringify(code)}`).toBe(code);
      }
    }
  });

  it("colors recognized syntax with `tok-` classes and leaves plain text and unknown languages unclassified", () => {
    const classes = (code: string, language: Parameters<typeof highlightLines>[1]): string => highlightLines(code, language).flat().map((piece) => piece.cls).join(" ");
    expect(classes(SAMPLES["javascript"] ?? "", "javascript")).toMatch(/tok-/);
    expect(classes(SAMPLES["json"] ?? "", "json")).toMatch(/tok-/);
    expect(classes(SAMPLES["markdown"] ?? "", "markdown")).toMatch(/tok-/);
    expect(classes("just text", "plain").trim()).toBe("");
  });

  it("names a fenced block's language from its info string, and an unknown or missing one is plain", () => {
    expect(languageOfFence("ts")).toBe("typescript");
    expect(languageOfFence("JSON title=x")).toBe("json");
    expect(languageOfFence("bash")).toBe("shell");
    expect(languageOfFence("fortran")).toBe("plain");
    expect(languageOfFence(undefined)).toBe("plain");
  });
});
