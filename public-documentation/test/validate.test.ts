import { describe, expect, it } from "vitest";
import { type Documentation, type Problem, validate } from "../src/index.js";
import { complete, documentation, input, notice, page, visual, written } from "./support/fixture.js";
import { loadInput } from "./support/load.js";

// UT-D2 (Story v3/004, plan §6.2): one accepting fixture, and one refusing fixture per rule V-01 to V-37, each yielding
// exactly that rule's problem with its file and line. The cases restate Landing's validate.test.ts at e0f52e4 as data.

const index = "content/basics/index.md";
const body = (markdown: string): Problem[] => validate(input({ [index]: `## Here {#here}\n\n${markdown}\n` }));
const navigation = (change: (data: Documentation) => void): Problem[] => {
  const data = documentation();
  change(data);
  return validate(input({}, data));
};
const without = (key: string) => complete.filter((line) => !line.startsWith(`${key}:`));
const replaced = (key: string, value: string) => complete.map((line) => (line.startsWith(`${key}:`) ? `${key}:${value}` : line));
const indented = (prefix: string) => visual(complete).split("\n").join(`\n${prefix}`);

describe("the validator accepts (UT-D2)", () => {
  it("the sound fixture, including the label Overview in two sections", () => {
    expect(validate(input())).toEqual([]);
  });

  it.each([
    ["a link to another page", "[x](/docs/basics/first/)"],
    ["a link to a section of another page", "[x](/docs/basics/deeper/one/#a-section)"],
    ["a link to a produced listing", "[x](/docs/extras/)"],
    ["a link to the Documentation home", "[x](/docs/)"],
    ["a link to a section of the same page", "[x](#here)"],
    ["a link to a page outside the Documentation", "[x](/demo/)"],
    ["an external link", "[x](https://example.com/)"],
    ["a reference-style link", "[x][ref]\n\n[ref]: /docs/basics/first/"],
    ["an image that exists, with alternative text", "![A diagram](/media/docs/diagram.svg)"],
    ["every callout kind", "> [!NOTE]\n> a\n\n> [!TIP]\n> b\n\n> [!WARNING]\n> c\n\n> [!INFO]\n> d"],
    ["terminal, output and code blocks", "```terminal\nls\n```\n\n```output\na\n```\n\n```json\n{}\n```"],
    ["nested heading levels", "### Deeper {#deeper}\n\n#### Deepest {#deepest}\n\n## Back up {#back-up}"],
    ["a complete placeholder", visual(complete)],
    ["a placeholder after a procedure's last step", `1. One.\n2. Two.\n\n${visual(complete)}`],
    ["a template with values", "```template\nrdd agent <id> --prompt <text>\n```"],
    ["agent commands with a blank line", "```agent\n/rdd-plan\n\n/rdd-tasks <slice>\n```"],
    ["a value in output or code", "```output\nPlan <abc>\n```\n\n```text\n<plan-id>\n```"],
  ])("%s", (_, markdown) => {
    expect(body(markdown)).toEqual([]);
  });
});

type Case = [rule: string, problems: () => Problem[], file: string, line: number | undefined];

const cases: Case[] = [
  ["V-01", () => navigation((d) => (d.navigation.groups[0]!.children as unknown[]).push(page("first", "Another first"))), "documentation.json", undefined],
  ["V-02", () => navigation((d) => ((d.navigation.groups[0]!.children[0] as { title: string }).title = " ")), "documentation.json", undefined],
  ["V-03", () => navigation((d) => ((d.navigation.groups[0]!.children[0] as { description: string }).description = "")), "documentation.json", undefined],
  ["V-04", () => navigation((d) => ((d.navigation.groups[0]!.children[2] as { title: string }).title = "First steps")), "documentation.json", undefined],
  ["V-05", () => navigation((d) => ((d.navigation.groups[0]!.children[2] as { description: string }).description = "About First steps.")), "documentation.json", undefined],
  ["V-06", () => navigation((d) => (d.navigation.home.readers = [{ who: "Lost", what: "", href: "/docs/lost/" }])), "documentation.json", undefined],
  ["V-07", () => validate(input({ "content/basics/stray.md": "" })), "content/basics/stray.md", undefined],
  ["V-08", () => validate(input({ "content/basics/first.md": null })), "documentation.json", undefined],
  ["V-09", () => validate(input({ [index]: "\n" })), index, undefined],
  ["V-10", () => validate(input({ "content/basics/first.md": "Some invented instructions." })), "content/basics/first.md", 1],
  ["V-11", () => body("# Title {#title}"), index, 3],
  ["V-12", () => body("#### Too deep {#too-deep}"), index, 3],
  ["V-13", () => body("## Unnamed"), index, 3],
  ["V-14", () => body("## Again {#here}"), index, 3],
  ["V-15", () => body("> [!DANGER]\n> no"), index, 3],
  ["V-16", () => body("<div>no</div>"), index, 3],
  ["V-17", () => body("```\nno\n```"), index, 3],
  ["V-18", () => body("- [ ] to do"), index, 3],
  ["V-19", () => body("![](/media/docs/diagram.svg)"), index, 3],
  ["V-20", () => body("![x](/media/docs/missing.svg)"), index, 3],
  ["V-21", () => body("[x](first.md)"), index, 3],
  ["V-22", () => body("[x](/docs/basics/nowhere/)"), index, 3],
  ["V-23", () => body("[x](#gone)"), index, 3],
  ["V-24", () => body(`> [!NOTE]\n> ${indented("> ")}`), index, 4],
  ["V-25", () => body(`1. One.\n\n${visual(complete)}\n\n2. Two.`), index, 5],
  ["V-26", () => body(visual([...complete, "just words"])), index, 10],
  ["V-27", () => body(visual([...complete, "size: large"])), index, 10],
  ["V-28", () => body(visual([...complete, "kind: diagram"])), index, 10],
  ["V-29", () => body(visual(replaced("caption", " "))), index, 8],
  ["V-30", () => body(visual(replaced("id", " VA-1"))), index, 4],
  ["V-31", () => body(visual(replaced("kind", " photo"))), index, 5],
  ["V-32", () => body(visual(without("alt"))), index, 3],
  ["V-33", () => validate(input({ [index]: `${written}\n${visual(complete)}\n`, "content/basics/deeper/one.md": `${written}\n${visual(complete)}\n` })), "content/basics/deeper/one.md", 5],
  ["V-34", () => body("```terminal\nrdd init\n/rdd-specify Add a page\n```"), index, 5],
  ["V-35", () => body("```terminal\nrdd update --confirm <plan-id>\n```"), index, 4],
  ["V-36", () => body("```template\nrdd update\n```"), index, 3],
  ["V-37", () => body("```agent\n/rdd-plan\nrdd validate\n```"), index, 5],
];

describe("the validator refuses, one fixture per rule (UT-D2)", () => {
  it("covers every rule V-01 to V-37 exactly once", () => {
    expect(cases.map(([rule]) => rule)).toEqual(Array.from({ length: 37 }, (_, i) => `V-${String(i + 1).padStart(2, "0")}`));
  });

  it.each(cases)("%s yields exactly that rule's problem, with its file and line", (rule, problems, file, line) => {
    const found = problems();
    expect(found.map((problem) => problem.rule)).toEqual([rule]);
    expect(found[0]!.file).toBe(file);
    expect(found[0]!.line).toBe(line);
    expect(found[0]!.message.length).toBeGreaterThan(0);
  });

  it("keeps Landing's message for each rule (examples)", () => {
    expect(cases[3]![1]()[0]!.message).toBe('/docs/basics/last/: the document title "First steps · Basics · Fixture Site" is also that of /docs/basics/first/');
    expect(cases[32]![1]()[0]!.message).toBe('the placeholder identifier "VA-10" is also used at content/basics/index.md:5');
    expect(body("[x](/docs/basics/first)")[0]!.message).toBe('the link "/docs/basics/first" points at no Documentation page (URLs end in /)');
  });

  it("reports five faults in one run, in a deterministic order", () => {
    const run = () =>
      validate(
        input({
          "content/basics/first.md": null,
          "content/basics/stray.md": "",
          [index]: "## Here {#here}\n\n## Unnamed\n\n```\nno\n```\n",
          "content/basics/deeper/one.md": "## A {#a}\n\n```terminal\nrdd x <value>\n```\n",
        }),
      );
    const first = run();
    expect(first.map((problem) => `${problem.rule} ${problem.file}${problem.line ? `:${problem.line}` : ""}`)).toEqual([
      "V-07 content/basics/stray.md",
      "V-08 documentation.json",
      "V-13 content/basics/index.md:3",
      "V-17 content/basics/index.md:5",
      "V-35 content/basics/deeper/one.md:4",
    ]);
    expect(run()).toEqual(first);
  });

  it("refuses a real page copy with one fault", () => {
    const real = loadInput();
    const file = "content/reference/platforms.md";
    expect(real.files[file]).toBeDefined();
    const faulty = { ...real, files: { ...real.files, [file]: `${real.files[file]}\n<div>no</div>\n` } };
    expect(validate(faulty).map((problem) => `${problem.rule} ${problem.file}`)).toEqual([`V-16 ${file}`]);
  });

  it("accepts a page not written yet that holds only a notice", () => {
    expect(validate(input({ "content/basics/first.md": notice }))).toEqual([]);
  });
});
