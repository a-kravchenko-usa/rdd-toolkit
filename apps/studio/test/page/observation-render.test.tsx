import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { STATUS_WORDS, initialObservation, reduce, viewOf } from "../../src/page/observation";
import type { ObservationModel, ObservationStatus } from "../../src/page/observation";
import { ProjectState, describe as describeEntry } from "../../src/page/tree";
import type { ConnectionState } from "../../src/page/connection";

// Story v2/003, slice 5 (FR-029, FR-030, NFR-6; AC-028, AC-029, AC-036): the view rendered to markup, with no browser.

const file = (name: string, size?: number): unknown => ({ name, type: "file", ...(size === undefined ? {} : { size }) });
const dir = (name: string, extra: Record<string, unknown> = {}): unknown => ({ name, type: "directory", ...extra });

function model(areas: Record<string, unknown>, status: ObservationStatus = { kind: "current" }, activity: unknown[] = []): ObservationModel {
  let m = reduce(initialObservation(), { type: "state", seq: 1, status, areas }).model;
  m = reduce(m, { type: "activity", items: activity }).model;
  return m;
}

const render = (m: ObservationModel, connection: ConnectionState = "connected"): string => renderToStaticMarkup(<ProjectState view={viewOf(m, connection)} />);
const present = (children: unknown[]): unknown => ({ presence: "present", node: dir("knowledge", { children }) });
const text = (markup: string): string => markup.replace(/<[^>]+>/g, " ").replace(/&#x27;/g, "'").replace(/&amp;/g, "&").replace(/\s+/g, " ").trim();
const escape = (value: string): string => value.replace(/&/g, "&amp;").replace(/'/g, "&#x27;");

describe("the status, in words and in one polite live region", () => {
  it.each(Object.entries(STATUS_WORDS).filter(([key]) => key !== "scanning"))("shows %s", (key, words) => {
    const [kind, reason] = key.split(":");
    const status = (reason === undefined ? { kind } : { kind, reason }) as ObservationStatus;
    expect(render(model({ knowledge: present([]) }, status))).toContain(`<p class="observation-status" role="status" aria-live="polite">${escape(words)}</p>`);
  });

  it("is the only live region of the observation, and no entry change alters its markup", () => {
    const small = render(model({ knowledge: present([file("a.md", 1)]) }));
    const large = render(model({ knowledge: present(Array.from({ length: 100 }, (_v, index) => file(`f${index}.md`, index))) }));
    const live = (markup: string): string[] => [...markup.matchAll(/<[^>]*(?:role="status"|aria-live)[^>]*>[^<]*<\/p>/g)].map((match) => match[0]);
    expect(live(small)).toHaveLength(1);
    expect(live(large)).toEqual(live(small));
  });

  it("shows no tree while scanning, while unavailable, and before any state, and still shows the activity place", () => {
    for (const status of [{ kind: "scanning" }, { kind: "unavailable", reason: "root-changed" }, { kind: "unavailable", reason: "platform" }] as ObservationStatus[]) {
      const markup = render(model({ knowledge: present([file("secret-looking.md")]) }, status));
      expect(markup).not.toContain("secret-looking.md");
      expect(markup).not.toContain('class="area"');
      expect(markup).toContain('aria-label="Activity"');
    }
    const waiting = render(initialObservation());
    expect(text(waiting)).toContain("Waiting for Studio…");
    expect(waiting).not.toContain('class="area"');
  });
});

describe("the tree and its markers, as words", () => {
  it("shows names exactly as text with their type and size, nested, in the order received", () => {
    const markup = render(model({ knowledge: present([dir("docs", { children: [file("a.md", 1234), file("b", 1)] }), file("z.md", 0)]) }));
    expect(markup).toContain('<span class="name">docs</span> — folder');
    expect(markup).toContain('<span class="name">a.md</span> — file, 1,234 bytes');
    expect(markup).toContain('<span class="name">b</span> — file, 1 byte<');
    expect(markup).toContain("file, 0 bytes");
    expect(markup.indexOf(">docs<")).toBeLessThan(markup.indexOf(">z.md<"));
  });

  it("shows a name with markup, quotes, a line break or a very long text as text, never as markup", () => {
    const names = ["<script>alert(1)</script>", `a"b'c&d`, "line\nbreak", "x".repeat(3000), "日本語 ü"];
    const markup = render(model({ knowledge: present(names.map((name) => file(name, 1))) }));
    expect(markup).not.toContain("<script");
    expect(markup).toContain("&lt;script&gt;alert(1)&lt;/script&gt;");
    expect(markup).toContain("日本語 ü");
  });

  it.each([
    ["a link", { name: "l", type: "symbolic" }, "l</span> — link"],
    ["another kind of entry", { name: "o", type: "other" }, "o</span> — other"],
    ["a folder whose contents cannot be read", dir("locked", { unreadable: true }), "folder — contents not readable"],
    ["a folder with names that cannot be shown", dir("odd", { children: [], hidden: 3 }), "folder — 3 entries cannot be shown"],
    ["a folder with one name that cannot be shown", dir("odd1", { children: [], hidden: 1 }), "folder — 1 entry cannot be shown"],
    ["a folder that was not read", dir("far"), "folder — not read"],
  ])("says %s in words", (_label, entry, expected) => {
    expect(render(model({ knowledge: present([entry]) }))).toContain(expected);
  });

  it("states an absent area, an area that is a link and an area that is not a folder, with no tree, and an empty area as empty", () => {
    expect(text(render(model({ knowledge: { presence: "absent" } })))).toContain("knowledge absent");
    expect(text(render(model({ knowledge: { presence: "symbolic" } })))).toContain("not observable: it is a link");
    expect(text(render(model({ knowledge: { presence: "not-directory" } })))).toContain("not observable: it is not a folder");
    expect(render(model({ knowledge: { presence: "absent" } }))).not.toContain("<ul>");
    expect(text(render(model({ knowledge: present([]) })))).toContain("empty");
  });

  it("states what was not read when the state is incomplete, with the folders named and the rest counted", () => {
    const markup = render(model({ knowledge: { presence: "present", node: dir("knowledge", { children: [] }), incomplete: { notRead: ["knowledge/a/b", "knowledge/c"], more: 5 } } }));
    expect(text(markup)).toContain("Incomplete: 7 folders not read");
    expect(markup).toContain("<li>knowledge/a/b</li>");
    expect(markup).toContain("and 5 more");
  });

  it("describes entries consistently", () => {
    expect(describeEntry({ name: "f", type: "file", size: 1_000_000 })).toBe("file, 1,000,000 bytes");
    expect(describeEntry({ name: "d", type: "directory", children: [] })).toBe("folder");
  });
});

describe("what may be out of date, and the activity (D-2, FR-024)", () => {
  const live = model({ knowledge: present([file("kept.md", 1)]) });

  it("says nothing is out of date when connected and current, and keeps the last tree marked, with the reason, otherwise", () => {
    expect(render(live)).not.toContain("Possibly out of date");
    for (const [connection, reason] of [["disconnected", "connection to Studio was lost"], ["gave-up", "connection to Studio was lost"], ["stopped", "Studio has stopped"]] as const) {
      const markup = render(live, connection);
      expect(markup).toContain("Possibly out of date.");
      expect(text(markup)).toContain(reason);
      expect(markup).toContain("kept.md");
    }
    const notCurrent = render(model({ knowledge: present([file("kept.md", 1)]) }, { kind: "not-current", reason: "resources" }));
    expect(text(notCurrent)).toContain("Possibly out of date. Not current: the system's file-watching resources are exhausted");
  });

  it("shows activity in its own labelled place, apart from the project tree, and says when there is none", () => {
    expect(text(render(live))).toContain("Activity No activity.");
    const busy = render(model({ knowledge: present([]) }, { kind: "current" }, [{ id: 1, kind: "command", label: "running a thing" }]));
    expect(busy).toContain('<section aria-label="Activity" class="activity"><h2>Activity</h2><ul><li>command: running a thing</li></ul></section>');
    expect(busy.indexOf('aria-label="Activity"')).toBeGreaterThan(busy.indexOf('class="area"'));
  });
});

describe("a read-only document (FR-030, AC-029)", () => {
  it("has no button, link, input, form, select, image or script in any state, and no tabindex", () => {
    const states = [
      model({ knowledge: present([file("a.md", 1), dir("d", { children: [file("b")] })]) }),
      model({ knowledge: { presence: "symbolic" } }),
      model({ knowledge: present([]) }, { kind: "not-current", reason: "stale" }, [{ id: 1, kind: "k", label: "l" }]),
      initialObservation(),
    ];
    for (const m of states) for (const connection of ["connected", "stopped", "gave-up"] as const) expect(render(m, connection)).not.toMatch(/<(a|button|input|select|textarea|form|img|script|iframe)\b|tabindex|href=|src=|onclick/i);
  });
});
