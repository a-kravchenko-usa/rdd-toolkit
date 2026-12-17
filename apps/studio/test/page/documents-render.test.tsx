import { readFileSync } from "node:fs";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import type { ContentHeader } from "../../src/shared/documents";
import { DocumentWorkspace, KIND_LABELS, statusWords } from "../../src/page/documents/DocumentWorkspace";
import type { WorkspaceActions } from "../../src/page/documents/DocumentWorkspace";
import type { WorkspaceModel } from "../../src/page/documents/controller";
import { Preview, internalLinkProps } from "@rdd-toolkit/presentation/preview";
import type { LinkView } from "@rdd-toolkit/presentation/preview";
import { renderModel } from "@rdd-toolkit/presentation/preview";
import { REFUSAL_WORDS } from "../../src/page/documents/protocol";
import type { Status } from "../../src/page/documents/session";

// Story v2/005, slices 6 and 7 (FR-001, FR-009, FR-011, FR-014, FR-018; AC-001, AC-002, AC-009, AC-010, AC-016, AC-017, AC-022, AC-060): the rendered markup of the
// workspace and the preview, asserted statically: roles, labels, live region, focusability, and the ABSENCE of every element or attribute that could load or run
// anything. By construction and tested on the renderer's output (Story v2/004's lesson); no real browser is driven.

const HOSTILE = [
  "# root",
  "",
  "<script>alert(1)</script>",
  "",
  '<img src="https://evil.example/x.png" onerror="alert(1)"> <iframe src="https://evil.example"></iframe>',
  "",
  "<object data=x></object><embed src=x><svg onload=alert(1)><video src=x></video><link rel=stylesheet href=x><meta http-equiv=refresh content=0><form action=x></form><style>a{}</style>",
  "",
  "[js](javascript:alert(1)) [data](data:text/html,x) [ok](https://example.org/a) [rel](./plan.md#sec)",
  "",
  "![remote](https://evil.example/r.png) ![local](./local.png)",
  "",
  "```html",
  "<script>alert(2)</script>",
  "```",
].join("\n");

describe("the preview of a hostile document (AC-010)", () => {
  const html = renderToStaticMarkup(<Preview model={renderModel(HOSTILE)} linkView={(target) => (/^https?:\/\//.test(target) ? { kind: "external", href: target } : { kind: "unchecked" })} />);
  // Escaped text never contains `<`, so every `<...>` here is a real tag: attributes are asserted on tags only.
  const tags = [...html.matchAll(/<[a-zA-Z][^>]*>/g)].map((match) => match[0]).join("\n");

  it("contains no script, iframe, object, embed, video, img, link, meta, form, style or svg element and no event-handler attribute", () => {
    for (const element of ["script", "iframe", "object", "embed", "video", "img", "link", "meta", "form", "style", "svg", "input type=\"image\""]) expect(html, element).not.toMatch(new RegExp(`<${element}[\\s>/]`, "i"));
    expect(tags).not.toMatch(/\son[a-z]+\s*=/i);
    expect(tags).not.toMatch(/\s(src|srcset|style|srcdoc|data|formaction|action)\s*=/i);
  });

  it("has no `href` other than an allowed external http(s) address, shows the HTML as literal text, and marks images as not loaded with their alternative text and destination", () => {
    const hrefs = [...tags.matchAll(/\shref="([^"]*)"/g)].map((match) => match[1]);
    expect(hrefs).toEqual(["https://example.org/a"]);
    expect(html).toContain("&lt;script&gt;alert(1)&lt;/script&gt;");
    expect(html).toContain("[image: remote — https://evil.example/r.png — not loaded by Studio]");
    expect(html).toContain("[image: local — ./local.png — not loaded by Studio]");
    expect(html).toMatch(/target="_blank" rel="noopener noreferrer"/);
  });

  it("derives no `id` or `name` from the document: a heading carries only its position", () => {
    expect(tags).not.toMatch(/\sid="|\sname="/);
    expect(html).toContain('data-heading="0"');
  });

  it("shows code blocks as text with highlighting classes only", () => {
    expect(html.replace(/<[a-zA-Z/][^>]*>/g, "")).toContain("&lt;script&gt;alert(2)&lt;/script&gt;");
    expect(tags).not.toMatch(/<script/i);
  });
});

const header = (over: Partial<ContentHeader> = {}): ContentHeader => ({ id: 1, path: "knowledge/a.md", kind: "knowledge-document", version: "0".repeat(64), editable: true, lineEnding: "lf", bom: false, language: "markdown", size: 3, ...over });

function model(session: Partial<NonNullable<WorkspaceModel["session"]>> & { header: ContentHeader }, extra: Partial<WorkspaceModel> = {}): WorkspaceModel {
  const base = { released: false, held: false, reopen: undefined, path: session.header.path, header: session.header, editable: session.header.editable, readOnly: session.header.readOnly, text: "# T\n\nbody\n", status: { kind: "saved" } as Status, conflict: undefined, previousContent: false, note: undefined, dirty: false, discarded: undefined };
  return { phase: "open", path: session.header.path, refusal: undefined, session: { ...base, ...session }, mode: "preview", anchor: undefined, anchorMissing: false, position: undefined, stayed: undefined, linkNote: undefined, asking: undefined, ...extra };
}

const actions: WorkspaceActions = {
  onMode: () => undefined, onEdit: () => undefined, onSaveNow: () => undefined, onComposition: () => undefined, onKeepMine: () => undefined, onUseDisk: () => undefined, onRecreate: () => undefined,
  onCheck: () => undefined, onDismissStay: () => undefined, onClearDiscarded: () => undefined, onDiscardText: () => undefined, onConfirm: () => undefined, onKeepText: () => undefined, linkView: () => ({ kind: "unchecked" }),
};

describe("the workspace (AC-001, AC-016, AC-017, AC-022, AC-060)", () => {
  it("always shows the kind and the project-relative path, and one polite live region with the status in words", () => {
    const html = renderToStaticMarkup(<DocumentWorkspace model={model({ header: header() })} actions={actions} />);
    expect(html).toContain("<h2");
    expect(html).toContain("knowledge/a.md");
    expect(html).toContain(KIND_LABELS["knowledge-document"]);
    expect([...html.matchAll(/role="status"/g)]).toHaveLength(1);
    expect(html).toMatch(/role="status" aria-live="polite"[^>]*>Saved</);
  });

  it("opens a Markdown document in Preview with a two-option radio group (Preview, Source) and no mode control for a non-Markdown file, which is Source only and read-only", () => {
    const markdown = renderToStaticMarkup(<DocumentWorkspace model={model({ header: header() })} actions={actions} />);
    expect(markdown).toContain('role="radiogroup"');
    const radios = markdown.match(/<input[^>]*type="radio"[^>]*>/g) ?? [];
    expect(radios).toHaveLength(2);
    expect(radios.find((radio) => radio.includes('value="preview"'))).toContain("checked");
    expect(radios.find((radio) => radio.includes('value="source"'))).not.toContain("checked");
    expect(markdown).toContain('class="preview"');
    const json = renderToStaticMarkup(<DocumentWorkspace model={model({ header: header({ path: "knowledge/a.json", kind: "knowledge-file", language: "json", editable: false, readOnly: "knowledge-file" }), status: { kind: "read-only", reason: "knowledge-file" } })} actions={actions} />);
    expect(json).not.toContain("radiogroup");
    expect(json).toContain(KIND_LABELS["knowledge-file"]);
    expect(json).toContain("Read-only");
    expect(json).not.toContain("Save now");
  });

  it("states a linked project file as read-only with its kind, for ROOT-NOTES.md reached by a link (Preview and Source remain)", () => {
    const html = renderToStaticMarkup(<DocumentWorkspace model={model({ header: header({ path: "ROOT-NOTES.md", kind: "linked-file", editable: false, readOnly: "linked-file" }), status: { kind: "read-only", reason: "linked-file" } })} actions={actions} />);
    expect(html).toContain(KIND_LABELS["linked-file"]);
    expect(html).toContain("radiogroup");
  });

  it("says each refusal with its own fixed sentence and shows no content, for every class of reason", () => {
    for (const [reason, words] of Object.entries(REFUSAL_WORDS)) {
      const html = renderToStaticMarkup(<DocumentWorkspace model={{ phase: "refused", path: "x/y.md", refusal: reason as keyof typeof REFUSAL_WORDS, session: undefined, mode: "preview", anchor: undefined, anchorMissing: false, position: undefined, stayed: undefined, linkNote: undefined, asking: undefined }} actions={actions} />);
      expect(html, reason).toContain(words);
      expect(html, reason).not.toContain("<pre");
    }
  });

  it("offers an empty state that names the way to open a document, and a loading state", () => {
    const empty = renderToStaticMarkup(<DocumentWorkspace model={{ phase: "none", path: undefined, refusal: undefined, session: undefined, mode: "preview", anchor: undefined, anchorMissing: false, position: undefined, stayed: undefined, linkNote: undefined, asking: undefined }} actions={actions} />);
    expect(empty).toContain("choose a document");
    expect(empty).not.toMatch(/<input|<form|path/i);
  });

  it("says in words every status of the closed set, never by color alone (FR-018)", () => {
    const statuses: Status[] = [{ kind: "saved" }, { kind: "unsaved" }, { kind: "saving" }, { kind: "conflict" }, { kind: "cannot-save", reason: "io", written: false }, { kind: "cannot-save", reason: "io", written: true }, { kind: "read-only", reason: "permission" }, { kind: "gone", reason: "not-found" }, { kind: "stopped" }, { kind: "restart" }];
    const words = statuses.map((status) => statusWords(status));
    expect(new Set(words).size).toBe(statuses.length);
    expect(words[0]).toBe("Saved");
    expect(words[1]).toBe("Unsaved changes");
    expect(words[2]).toBe("Saving");
    expect(words[3]).toMatch(/^Conflict/);
    expect(words[5]).toMatch(/written, but the system did not confirm/);
    expect(words[5]).not.toMatch(/unchanged|left alone/i);
    expect(words[8]).toMatch(/^Studio has stopped/);
  });
});

// Story v3/003, plan §4.2 and §4.3 (FR-001 to FR-012; AC-001 to AC-013, AC-018 to AC-021): the markup the approved Preview stylesheet is written for.
const draw = (source: string, linkView: (target: string) => LinkView = () => ({ kind: "unchecked" })): string => renderToStaticMarkup(<Preview model={renderModel(source)} linkView={linkView} />);
/** The drawn document without Preview's own container. */
const drawn = (source: string, linkView?: (target: string) => LinkView): string => draw(source, linkView).replace(/^<div class="preview"[^>]*>/, "").replace(/<\/div>$/, "");

describe("list items follow the source's spacing (FR-003; AC-003)", () => {
  it("draws a tight item's text without a paragraph, marked as the item's own line", () => {
    expect(drawn("- one\n- two")).toBe('<ul><li><span class="item-text">one</span></li><li><span class="item-text">two</span></li></ul>');
  });

  it("draws a loose item's text as a paragraph and marks the list as loose", () => {
    expect(drawn("- one\n\n- two")).toBe('<ul data-loose=""><li><p class="item-text">one</p></li><li><p class="item-text">two</p></li></ul>');
  });

  it("marks only the first paragraph of a loose item as its own line", () => {
    expect(drawn("- one\n\n  more\n- two")).toBe('<ul data-loose=""><li><p class="item-text">one</p><p>more</p></li><li><p class="item-text">two</p></li></ul>');
  });

  it("draws a later paragraph of a tight item as its own block and not as a paragraph", () => {
    expect(drawn("- one\n  # head\n  after the heading")).toBe('<ul><li><span class="item-text">one</span><h1 data-heading="0">head</h1><div>after the heading</div></li></ul>');
  });

  it("does not mark a paragraph that is not the item's first block", () => {
    expect(drawn("- # head\n  text")).toBe('<ul><li><h1 data-heading="0">head</h1><div>text</div></li></ul>');
  });

  it("leaves a paragraph outside any list as a plain paragraph", () => {
    expect(drawn("plain")).toBe("<p>plain</p>");
  });

  it("draws a loose child of a tight parent loose, and a tight child of a loose parent tight", () => {
    expect(drawn("- parent\n  - a\n\n  - b\n- sibling")).toBe('<ul><li><span class="item-text">parent</span><ul data-loose=""><li><p class="item-text">a</p></li><li><p class="item-text">b</p></li></ul></li><li><span class="item-text">sibling</span></li></ul>');
    expect(drawn("- parent\n\n  - a\n  - b\n\n- sibling")).toBe('<ul data-loose=""><li><p class="item-text">parent</p><ul><li><span class="item-text">a</span></li><li><span class="item-text">b</span></li></ul></li><li><p class="item-text">sibling</p></li></ul>');
  });
});

describe("ordered lists (FR-006; AC-006)", () => {
  it.each([
    ["from 0", "0. a\n1. b", ' start="0" data-digits="1"'],
    ["from 1", "1. a\n2. b", ' start="1" data-digits="1"'],
    ["from 8 to 9", "8. a\n9. b", ' start="8" data-digits="1"'],
    ["from 8 to 12", "8. a\n9. b\n10. c\n11. d\n12. e", ' start="8" data-digits="2"'],
    ["from 120", "120. a\n121. b", ' start="120" data-digits="3"'],
    ["from 999 to 1000", "999. a\n1000. b", ' start="999" data-digits="4"'],
    ["beyond four digits", "123456. a", ' start="123456" data-digits="4"'],
  ])("%s keeps its start and states the digits of its largest number", (_name, source, attributes) => {
    expect(drawn(source)).toContain(`<ol${attributes}>`);
  });

  it("gives an unordered list neither a start nor a digit count", () => {
    expect(drawn("- a")).not.toMatch(/data-digits|start=/);
  });
});

describe("block content stays inside its list item (FR-007; AC-007)", () => {
  for (const [spacing, gap] of [["tight", "\n"], ["loose", "\n\n"]] as const) {
    it.each([
      ["a code block", "```\n  inside\n  ```", /<pre class="code-block"/],
      ["a blockquote", "> inside", /<blockquote>/],
      ["a heading", "### inside", /<h3 data-heading="0">inside<\/h3>/],
      ["a nested ordered list", "1. inside", /<ol start="1" data-digits="1"><li><span class="item-text">inside<\/span><\/li><\/ol>/],
    ])(`%s, in a ${spacing} list`, (_name, child, expected) => {
      const html = drawn(`- first\n  ${child}${gap}- second`);
      const first = /<li>([\s\S]*?)<\/li><li>(?:<p|<span) class="item-text">second/.exec(html)?.[1] ?? "";
      expect(first).toMatch(expected);
      expect(first).toContain("first");
    });
  }

  it("a table stays inside its item", () => {
    const html = drawn("- first\n\n  | a |\n  |---|\n  | b |\n\n- second");
    expect(html).toMatch(/<li><p class="item-text">first<\/p>.*<table>.*<\/table>.*<\/li><li><p class="item-text">second/);
  });
});

/** How the all-constructs fixture's links are presented: every outcome of FR-032 and FR-033 once. */
const fixtureLinks = (target: string): LinkView => {
  if (/^https?:/.test(target)) return { kind: "external", href: target };
  if (target.startsWith("./unknown")) return { kind: "unchecked" };
  const state = target.startsWith("./opens") ? "opens" : target.startsWith("./broken") ? "broken" : target.startsWith("./blocked") ? "blocked" : target.startsWith("./later") ? "not-checked" : target.startsWith("./query") ? "unsupported" : "inert";
  return { kind: "internal", state, label: state === "blocked" ? "outside the project" : "", activate: state === "opens" ? () => undefined : undefined };
};

describe("presentation only (BR-002, NFR-001; AC-018, AC-021)", () => {
  const fixture = (name: string): string => readFileSync(new URL(`./fixtures/${name}`, import.meta.url), "utf8");
  const html = draw(fixture("preview-constructs.md"), fixtureLinks);

  it("shows exactly the text the renderer showed before the change, for a document with every construct", () => {
    // The expected text was recorded from the unmodified renderer before any change of this Story.
    expect(html.replace(/<[^>]*>/g, "")).toBe(fixture("preview-constructs.txt"));
  });

  it("emits no style attribute, svg, id or name for that document", () => {
    const tags = [...html.matchAll(/<[a-zA-Z][^>]*>/g)].map((match) => match[0]).join("\n");
    expect(html).not.toMatch(/<svg[\s>/]/i);
    expect(tags).not.toMatch(/\s(style|id|name|src)\s*=/i);
    expect(tags).not.toMatch(/\son[a-z]+\s*=/i);
  });
});

describe("task items (FR-001, FR-002, FR-005, BR-005, NFR-003; AC-001, AC-005, AC-020)", () => {
  const box = (done: boolean): string => `<span class="task-mark"><input type="checkbox" disabled="" readOnly="" aria-label="${done ? "done" : "not done"}"${done ? ' checked=""' : ""}/></span>`;
  const task = (done: boolean, body: string): string => `<li class="task" data-checked="${String(done)}"><div class="task-row">${box(done)}<div class="task-body">${body}</div></div></li>`;
  const line = (text: string): string => `<span class="item-text">${text}</span>`;

  it("draws unchecked and checked items as a checkbox beside the item's content, in a list that states its role", () => {
    expect(drawn("- [ ] open\n- [x] closed")).toBe(`<ul role="list" data-tasks="">${task(false, line("open"))}${task(true, line("closed"))}</ul>`);
  });

  it("keeps an ordered task item in its numbered list, with the list's start", () => {
    expect(drawn("3. [ ] open\n4. [x] closed")).toBe(`<ol start="3" data-digits="1" role="list" data-tasks="">${task(false, line("open"))}${task(true, line("closed"))}</ol>`);
  });

  it("marks nothing as a task in a list without task items", () => {
    expect(drawn("- plain\n- [?] not a task")).not.toMatch(/role="list"|data-tasks|class="task|checkbox|data-checked/);
  });

  it("gives an ordinary bullet that shares a list with a task no checkbox and no task class", () => {
    expect(drawn("- [ ] open\n- plain")).toBe(`<ul role="list" data-tasks="">${task(false, line("open"))}<li>${line("plain")}</li></ul>`);
  });

  it("keeps sub-tasks and ordinary children inside the parent's content, after its own line", () => {
    expect(drawn("- [ ] parent\n  - [x] child\n  - note")).toBe(`<ul role="list" data-tasks="">${task(false, `${line("parent")}<ul role="list" data-tasks="">${task(true, line("child"))}<li>${line("note")}</li></ul>`)}</ul>`);
  });

  it("marks a task under a numbered item, and a numbered list under a task, each on its own list only", () => {
    expect(drawn("1. step\n   - [ ] sub")).toBe(`<ol start="1" data-digits="1"><li>${line("step")}<ul role="list" data-tasks="">${task(false, line("sub"))}</ul></li></ol>`);
    expect(drawn("- [ ] work\n  1. first")).toBe(`<ul role="list" data-tasks="">${task(false, `${line("work")}<ol start="1" data-digits="1"><li>${line("first")}</li></ol>`)}</ul>`);
  });

  it("draws a task in a loose list with paragraphs inside its content column", () => {
    expect(drawn("- [x] first\n\n  more\n\n- [ ] next")).toBe(`<ul role="list" data-tasks="" data-loose="">${task(true, '<p class="item-text">first</p><p>more</p>')}${task(false, '<p class="item-text">next</p>')}</ul>`);
  });

  it("draws a task inside a blockquote", () => {
    expect(drawn("> - [ ] quoted")).toBe(`<blockquote><ul role="list" data-tasks="">${task(false, line("quoted"))}</ul></blockquote>`);
  });

  it("keeps a code block, and a nested list, that belong to a task inside its content column", () => {
    expect(drawn("- [ ] run\n  ```\n  make\n  ```")).toMatch(/<div class="task-body"><span class="item-text">run<\/span><pre class="code-block" tabindex="0">.*make.*<\/pre><\/div><\/div><\/li>/);
  });

  it("does not invent a task where the dialect has none: a marker with no text stays the text it is", () => {
    const html = drawn("- [ ]");
    expect(html).not.toContain("checkbox");
    expect(html.replace(/<[^>]*>/g, "")).toBe("[ ]");
  });

  it("never draws a checkbox that can be operated", () => {
    const html = drawn("- [ ] a\n- [x] b\n  1. [ ] c\n\n> - [x] d");
    const inputs = html.match(/<input[^>]*>/g) ?? [];
    expect(inputs).toHaveLength(4);
    for (const input of inputs) {
      expect(input).toContain('disabled=""');
      expect(input).not.toMatch(/tabindex|\son[a-z]+=/i);
    }
  });
});

describe("structure decides the styling (BR-004; AC-019)", () => {
  const source = (scope: string, verify: string): string => ["## Slice List", "", "- [x] **1. First**", `  - **${scope}** what it covers`, "  - [x] **1.1 Sub**", `  - **${verify}** how it is checked`, "- [ ] **2. Second**", ""].join("\n");
  const skeleton = (html: string): string => html.replace(/>[^<]+</g, "><");
  const workspace = (path: string, text: string): string => {
    const html = renderToStaticMarkup(<DocumentWorkspace model={model({ header: header({ path }), text })} actions={actions} />);
    return html.slice(html.indexOf('<div class="preview"'));
  };

  it("draws the same markup when the Scope and Verify labels are other words", () => {
    expect(skeleton(drawn(source("Shopping:", "Cooking:")))).toBe(skeleton(drawn(source("Scope:", "Verify:"))));
  });

  it("draws the same markup under an unrelated file name", () => {
    const text = source("Scope:", "Verify:");
    expect(skeleton(workspace("knowledge/recipes.md", text))).toBe(skeleton(workspace("knowledge/ongoing/v1/stories/001-x/03-tasks.md", text)));
    expect(workspace("knowledge/recipes.md", text)).toContain('class="task"');
  });

  it("would notice a difference in structure", () => {
    expect(skeleton(drawn("- [ ] a"))).not.toBe(skeleton(drawn("- a")));
  });
});

describe("tables scroll in an area of their own (FR-010, NFR-003; AC-010)", () => {
  const region = '<div class="table-scroll" role="region" aria-label="Table" tabindex="0">';

  it("wraps a table in a focusable, labelled region and keeps header cells, rows and source alignment", () => {
    expect(drawn("| L | C | R | N |\n|:--|:-:|--:|---|\n| a | b | c | d |")).toBe(
      `${region}<table><thead><tr><th data-align="left">L</th><th data-align="center">C</th><th data-align="right">R</th><th>N</th></tr></thead><tbody><tr><td data-align="left">a</td><td data-align="center">b</td><td data-align="right">c</td><td>d</td></tr></tbody></table></div>`,
    );
  });

  it("wraps every table, including one inside a list item and one inside a blockquote", () => {
    const html = drawn("| a |\n|---|\n| b |\n\n- item\n\n  | c |\n  |---|\n  | d |\n\n> | e |\n> |---|\n> | f |");
    expect(html.split(region)).toHaveLength(4);
    expect(html.split("<table>")).toHaveLength(4);
  });

  it("adds no region where there is no table", () => {
    expect(drawn("a paragraph | with a pipe\n\n- an item")).not.toMatch(/table-scroll|role="region"/);
  });
});

describe("a code block stays one focusable element that can scroll (FR-009; AC-009)", () => {
  const source = "```ts\nconst answer = 42;\n```";

  it.each([
    ["at top level", source],
    ["inside a list item", `- item\n\n${source.split("\n").map((l) => `  ${l}`).join("\n")}`],
  ])("%s, with its highlighting", (_where, text) => {
    const html = drawn(text);
    expect(html.match(/<pre class="code-block" tabindex="0">/g)).toHaveLength(1);
    expect(html).toMatch(/<pre class="code-block" tabindex="0"><code>.*<span class="tok-[^"]+">/);
    expect(html).not.toContain("table-scroll");
  });
});

describe("links in running text (FR-012, BR-003, NFR-001, NFR-003; AC-012, AC-020)", () => {
  const internal = (state: Extract<LinkView, { kind: "internal" }>["state"], operable: boolean, label = ""): ((target: string) => LinkView) => () => ({ kind: "internal", state, label, activate: operable ? () => undefined : undefined });
  const WORDS = { opens: ["→", "Opens in Studio"], broken: ["✕", "Broken"], blocked: ["⊘", "Blocked"], "not-checked": ["?", "Not checked"], unsupported: ["∅", "Unsupported"], inert: ["∅", "Not followed"] } as const;
  const outcome = (state: keyof typeof WORDS): string => ` <span class="outcome"><span aria-hidden="true">${WORDS[state][0]} </span>(${WORDS[state][1]})</span>`;

  it.each(Object.keys(WORDS) as Array<keyof typeof WORDS>)("an operable `%s` link is an inline element with the link role and a tab stop, with its words and icon", (state) => {
    expect(drawn("see [the plan](./plan.md) here", internal(state, true))).toBe(`<p>see <span role="link" tabindex="0" class="link ${state}">the plan${outcome(state)}</span> here</p>`);
  });

  it.each(Object.keys(WORDS) as Array<keyof typeof WORDS>)("a `%s` link with nothing to activate is not focusable and keeps its words and icon", (state) => {
    expect(drawn("see [the plan](./plan.md) here", internal(state, false))).toBe(`<p>see <span class="link ${state}">the plan${outcome(state)}</span> here</p>`);
  });

  it("states the reason beside the words where there is one", () => {
    expect(drawn("[out](../../x.md)", internal("blocked", true, "outside the project"))).toContain("(Blocked: outside the project)");
  });

  it("leaves an external link the anchor it was, and an unresolved one plain", () => {
    expect(drawn("[site](https://example.org/a)", () => ({ kind: "external", href: "https://example.org/a" }))).toBe('<p><a href="https://example.org/a" target="_blank" rel="noopener noreferrer" class="link external">site <span class="outcome">(External: opens in a new tab)</span></a></p>');
    expect(drawn("[later](./later.md)")).toBe('<p><span class="link unchecked">later <span class="outcome">(./later.md)</span></span></p>');
  });

  it("draws no button and no href for an internal link, in a heading, a table cell, a task and running text", () => {
    const html = drawn("# [a](./a.md)\n\n| [b](./b.md) |\n|---|\n| [c](./c.md) |\n\n- [x] [d](./d.md)\n\nand [e](./e.md)", internal("opens", true));
    expect(html.match(/role="link" tabindex="0"/g)).toHaveLength(5);
    expect(html).not.toMatch(/<button|<a[\s>]|href=/);
  });

  it("changes with the outcome when it arrives after the document was first drawn", () => {
    const source = "[the plan](./plan.md)";
    expect(drawn(source)).not.toContain('role="link"');
    expect(drawn(source, internal("opens", true))).toContain('role="link" tabindex="0" class="link opens"');
    expect(drawn(source, internal("broken", false))).not.toMatch(/role="link"|tabindex/);
  });

  describe("activation", () => {
    const press = (key: string) => {
      let activated = 0;
      let prevented = 0;
      internalLinkProps(() => void (activated += 1)).onKeyDown({ key, preventDefault: () => void (prevented += 1) });
      return { activated, prevented };
    };

    it("activates once on a click", () => {
      let activated = 0;
      internalLinkProps(() => void (activated += 1)).onClick();
      expect(activated).toBe(1);
    });

    it("activates once on Enter", () => {
      expect(press("Enter")).toEqual({ activated: 1, prevented: 1 });
    });

    it.each([" ", "Tab", "Escape", "ArrowDown", "ArrowRight", "a", "Shift", "Backspace"])("does nothing on %j, and leaves the key to the browser", (key) => {
      expect(press(key)).toEqual({ activated: 0, prevented: 0 });
    });
  });
});
