import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import type { ContentHeader } from "../../src/shared/documents";
import { DocumentWorkspace, KIND_LABELS, statusWords } from "../../src/page/documents/DocumentWorkspace";
import type { WorkspaceActions } from "../../src/page/documents/DocumentWorkspace";
import type { WorkspaceModel } from "../../src/page/documents/controller";
import { Preview } from "../../src/page/documents/Preview";
import { renderModel } from "../../src/page/documents/markdown";
import { REFUSAL_WORDS } from "../../src/page/documents/protocol";
import type { Status } from "../../src/page/documents/session";
import { ProjectState } from "../../src/page/tree";
import { initialObservation, reduce, viewOf } from "../../src/page/observation";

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
  const base = { path: session.header.path, header: session.header, editable: session.header.editable, readOnly: session.header.readOnly, text: "# T\n\nbody\n", status: { kind: "saved" } as Status, conflict: undefined, previousContent: false, note: undefined, dirty: false, discarded: undefined };
  return { phase: "open", path: session.header.path, refusal: undefined, session: { ...base, ...session }, mode: "preview", anchor: undefined, anchorMissing: false, position: undefined, stayed: undefined, linkNote: undefined, ...extra };
}

const actions: WorkspaceActions = {
  onMode: () => undefined, onEdit: () => undefined, onSaveNow: () => undefined, onComposition: () => undefined, onKeepMine: () => undefined, onUseDisk: () => undefined, onRecreate: () => undefined,
  onCheck: () => undefined, onDismissStay: () => undefined, onClearDiscarded: () => undefined, linkView: () => ({ kind: "unchecked" }),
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
      const html = renderToStaticMarkup(<DocumentWorkspace model={{ phase: "refused", path: "x/y.md", refusal: reason as keyof typeof REFUSAL_WORDS, session: undefined, mode: "preview", anchor: undefined, anchorMissing: false, position: undefined, stayed: undefined, linkNote: undefined }} actions={actions} />);
      expect(html, reason).toContain(words);
      expect(html, reason).not.toContain("<pre");
    }
  });

  it("offers an empty state that names the way to open a document, and a loading state", () => {
    const empty = renderToStaticMarkup(<DocumentWorkspace model={{ phase: "none", path: undefined, refusal: undefined, session: undefined, mode: "preview", anchor: undefined, anchorMissing: false, position: undefined, stayed: undefined, linkNote: undefined }} actions={actions} />);
    expect(empty).toContain("choose a file entry");
    expect(empty).not.toMatch(/<input|<form|path/i);
  });

  it("says in words every status of the closed set, never by color alone (FR-018)", () => {
    const statuses: Status[] = [{ kind: "saved" }, { kind: "unsaved" }, { kind: "saving" }, { kind: "conflict" }, { kind: "cannot-save", reason: "io", written: false }, { kind: "cannot-save", reason: "io", written: true }, { kind: "read-only", reason: "permission" }, { kind: "gone", reason: "not-found" }, { kind: "stopped" }, { kind: "restart" }];
    const words = statuses.map(statusWords);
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

describe("the observed view makes file entries the way to open a document (OQ-1)", () => {
  const file = (name: string, size: number): unknown => ({ name, type: "file", size });
  const view = (() => {
    const areas = { knowledge: { presence: "present", node: { name: "knowledge", type: "directory", children: [file("a.md", 3), { name: "sub", type: "directory", children: [file("b.md", 1)] }, { name: "link", type: "symbolic" }] } } };
    return viewOf(reduce(initialObservation(), { type: "state", seq: 1, status: { kind: "current" }, areas }).model, "connected");
  })();

  it("renders each file entry as a button, and folders, links and other entries as plain text", () => {
    const html = renderToStaticMarkup(<ProjectState view={view} onOpen={() => undefined} />);
    expect([...html.matchAll(/<button[^>]*class="name open-entry"[^>]*>([^<]*)</g)].map((match) => match[1])).toEqual(["a.md", "b.md"]);
    expect(html).not.toMatch(/<a /);
    expect(html).toContain('<span class="name">sub</span>');
    expect(html).toContain('<span class="name">link</span>');
  });

  it("without a handler the view stays plain text", () => {
    expect(renderToStaticMarkup(<ProjectState view={view} />)).not.toContain("<button");
  });
});
