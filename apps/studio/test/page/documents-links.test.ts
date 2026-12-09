import { existsSync, readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { DocumentController } from "../../src/page/documents/controller";
import { Navigation } from "../../src/page/documents/navigation";
import type { HistoryEnvironment } from "../../src/page/documents/navigation";
import { resolveLink } from "../../src/page/documents/paths";
import type { ContentHeader } from "../../src/shared/documents";

// Story v2/005, slice 8 (FR-032, FR-033, FR-034; AC-039 to AC-043): the resolution of link targets, as a pure function, over every link of the repository's own
// Knowledge; and the controller's presentation of each outcome with fake sending.

const repo = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..", "..", "..");

describe("resolveLink (FR-032, AC-039, AC-040)", () => {
  const from = "knowledge/ongoing/v2/stories/005-x/01-spec.md";

  it("resolves a relative target against the directory of the containing document, and a target beginning with `/` against the project root", () => {
    expect(resolveLink("./02-plan.md", from)).toEqual({ kind: "internal", path: "knowledge/ongoing/v2/stories/005-x/02-plan.md", fragment: undefined });
    expect(resolveLink("../002-y/04-reconcile.md#3-registries", from)).toEqual({ kind: "internal", path: "knowledge/ongoing/v2/stories/002-y/04-reconcile.md", fragment: "3-registries" });
    expect(resolveLink("/ROOT-NOTES.md#purpose", from)).toEqual({ kind: "internal", path: "ROOT-NOTES.md", fragment: "purpose" });
    expect(resolveLink("/tests/x.diff", from)).toEqual({ kind: "internal", path: "tests/x.diff", fragment: undefined });
    expect(resolveLink("#sec", from)).toEqual({ kind: "internal", path: from, fragment: "sec" });
    expect(resolveLink("a/./b/../c.md", "x.md")).toEqual({ kind: "internal", path: "a/c.md", fragment: undefined });
  });

  it("decodes `%` escapes exactly once: `%20` becomes a space, a doubly encoded target is not decoded twice, and a malformed escape is unsupported", () => {
    expect(resolveLink("a%20b.md", "x.md")).toEqual({ kind: "internal", path: "a b.md", fragment: undefined });
    expect(resolveLink("a%2520b.md", "x.md")).toEqual({ kind: "internal", path: "a%20b.md", fragment: undefined });
    expect(resolveLink("%2e%2e/x.md", "a/b.md")).toEqual({ kind: "internal", path: "x.md", fragment: undefined });
    expect(resolveLink("%E0%A4%A.md", "x.md")).toEqual({ kind: "unsupported" });
  });

  it("a target that climbs above the project root is outside the project; a query is unsupported; an empty target is unsupported", () => {
    expect(resolveLink("../../../../etc/hosts", "knowledge/a.md")).toEqual({ kind: "outside" });
    expect(resolveLink("../x.md", "a.md")).toEqual({ kind: "outside" });
    expect(resolveLink("/../x.md", "a/b.md")).toEqual({ kind: "outside" });
    expect(resolveLink("./plan.md?raw", "a/b.md")).toEqual({ kind: "unsupported" });
    expect(resolveLink("", "a.md")).toEqual({ kind: "unsupported" });
    expect(resolveLink("/", "a.md")).toEqual({ kind: "unsupported" });
  });

  it("`http` and `https` are external; `javascript:`, `data:`, `file:`, `vbscript:`, `mailto:`, unknown schemes and network-path references are inert text", () => {
    expect(resolveLink("https://example.org/a", "a.md")).toEqual({ kind: "external", href: "https://example.org/a" });
    expect(resolveLink("HTTP://example.org", "a.md").kind).toBe("external");
    for (const target of ["javascript:alert(1)", "JavaScript:alert(1)", "data:text/html,x", "file:///etc/passwd", "vbscript:x", "mailto:a@b.c", "tel:1", "ftp://x", "custom+scheme:y", "//evil.example/x", "\\\\host\\share"]) expect(resolveLink(target, "a.md"), target).toEqual({ kind: "inert" });
  });

  it("every link in the repository's Knowledge resolves, and nearly every internal one names an existing file or folder (the same files as on the hosting service)", () => {
    let internal = 0;
    let existing = 0;
    const missing: string[] = [];
    let links = 0;
    const walk = (directory: string): string[] =>
      readdirSync(directory, { recursive: true, withFileTypes: true })
        .filter((entry) => entry.isFile() && entry.name.endsWith(".md"))
        .map((entry) => path.join(entry.parentPath, entry.name));
    for (const file of [...walk(path.join(repo, "knowledge"))]) {
      const fromPath = path.relative(repo, file).split(path.sep).join("/");
      for (const match of readFileSync(file, "utf8").matchAll(/\[[^\]]*\]\(([^)\s]+)\)/g)) {
        links++;
        const resolved = resolveLink(match[1] ?? "", fromPath);
        expect(["external", "inert", "unsupported", "outside", "internal"]).toContain(resolved.kind);
        if (resolved.kind !== "internal") continue;
        internal++;
        if (existsSync(path.join(repo, resolved.path))) existing++;
        else missing.push(`${fromPath} -> ${match[1] ?? ""}`);
      }
    }
    expect(links).toBeGreaterThan(300);
    expect(internal).toBeGreaterThan(200);
    expect(existing / internal, missing.slice(0, 5).join("\n")).toBeGreaterThan(0.9);
  });
});

const V = (n: number): string => n.toString(16).padStart(64, "0");
const header = (over: Partial<ContentHeader> = {}): ContentHeader => ({ id: 1, path: "knowledge/a.md", kind: "knowledge-document", version: V(1), editable: true, lineEnding: "lf", bom: false, language: "markdown", size: 5, ...over });
function frame(head: unknown, body: string): Uint8Array {
  const json = new TextEncoder().encode(JSON.stringify(head));
  const bytes = new TextEncoder().encode(body);
  const out = new Uint8Array(5 + json.length + bytes.length);
  out[0] = 2;
  new DataView(out.buffer).setUint32(1, json.length);
  out.set(json, 5);
  out.set(bytes, 5 + json.length);
  return out;
}

function make() {
  const texts: Array<Record<string, unknown>> = [];
  const env: HistoryEnvironment = { state: () => undefined, hash: () => "", push: () => undefined, replace: () => undefined, onPop: () => () => undefined };
  const controller = new DocumentController({ send: (text) => (texts.push(JSON.parse(text) as Record<string, unknown>), true), sendBinary: () => true, scheduler: { set: () => 1, clear: () => undefined }, now: () => 0, changed: () => undefined, navigation: new Navigation(env, "i") });
  return { controller, texts };
}

describe("the presentation of every link outcome (FR-033; AC-041)", () => {
  const SOURCE = ["[plan](./plan.md)", "[sec](./other.md#there)", "[missing](./missing.md)", "[env](/.env)", "[link](/linked/doc.md)", "[out](../../x)", "[dir](/knowledge/sub)", "[ext](https://example.org)", "[js](javascript:alert(1))", "[q](./plan.md?raw)", "[self](#intro)", "[bad](#nowhere)", "", "# Intro"].join("\n\n");

  it("asks ONE bounded question for the internal targets of the rendering and shows each outcome in words: opens, broken, blocked, external, unsupported, not checked", async () => {
    const { controller, texts } = make();
    await controller.open({ path: "knowledge/a.md" }, { push: true });
    controller.receiveFrame(frame(header({ id: (texts[0] as { id: number }).id }), SOURCE));
    const asked = texts.filter((message) => message["type"] === "doc-links");
    expect(asked).toHaveLength(1);
    expect(asked[0]).toMatchObject({ from: "knowledge/a.md", targets: ["knowledge/plan.md", "knowledge/other.md", "knowledge/missing.md", ".env", "linked/doc.md", "knowledge/sub"] });
    // before the answer every internal link is shown as not checked, never as working
    expect(controller.linkView("./plan.md")).toMatchObject({ kind: "internal", state: "not-checked" });
    controller.receiveReply({ type: "doc-link-outcomes", id: (asked[0] as { id: number }).id, outcomes: [{ state: "opens", kind: "knowledge-document" }, { state: "opens", kind: "knowledge-document" }, { state: "not-found" }, { state: "blocked", reason: "protected" }, { state: "blocked", reason: "symbolic" }, { state: "blocked", reason: "not-regular" }] });
    expect(controller.linkView("./plan.md")).toMatchObject({ kind: "internal", state: "opens" });
    expect(controller.linkView("./missing.md")).toMatchObject({ kind: "internal", state: "broken" });
    expect(controller.linkView("/.env")).toMatchObject({ kind: "internal", state: "blocked", label: expect.stringContaining("protected") as unknown as string });
    expect(controller.linkView("/linked/doc.md")).toMatchObject({ state: "blocked" });
    expect(controller.linkView("/knowledge/sub")).toMatchObject({ state: "blocked" });
    expect(controller.linkView("../../x")).toMatchObject({ state: "blocked", label: "outside the project" });
    expect(controller.linkView("https://example.org")).toEqual({ kind: "external", href: "https://example.org" });
    expect(controller.linkView("javascript:alert(1)")).toMatchObject({ state: "inert", activate: undefined });
    expect(controller.linkView("./plan.md?raw")).toMatchObject({ state: "unsupported", activate: undefined });
    expect(controller.linkView("#intro")).toMatchObject({ state: "opens" });
    expect(controller.linkView("#nowhere")).toMatchObject({ state: "broken", label: "no such section" });
  });

  it("a section fragment in another document is checked by reading that document, and a missing one is shown as broken at render time", async () => {
    const { controller, texts } = make();
    await controller.open({ path: "knowledge/a.md" }, { push: true });
    controller.receiveFrame(frame(header({ id: (texts[0] as { id: number }).id }), "[ok](./other.md#there) [gone](./other.md#nope)"));
    const asked = texts.find((message) => message["type"] === "doc-links") as { id: number };
    controller.receiveReply({ type: "doc-link-outcomes", id: asked.id, outcomes: [{ state: "opens", kind: "knowledge-document" }] });
    const probe = texts.filter((message) => message["type"] === "doc-open").at(-1) as { id: number; path: string };
    expect(probe.path).toBe("knowledge/other.md");
    controller.receiveFrame(frame(header({ id: probe.id, path: "knowledge/other.md" }), "# There\n\ntext"));
    expect(controller.linkView("./other.md#there")).toMatchObject({ state: "opens" });
    expect(controller.linkView("./other.md#nope")).toMatchObject({ state: "broken", label: "no such section" });
  });

  it("activating a broken or blocked link says its fixed reason, opens nothing and creates nothing; activating an opening link asks to open it with its anchor", async () => {
    const { controller, texts } = make();
    await controller.open({ path: "knowledge/a.md" }, { push: true });
    controller.receiveFrame(frame(header({ id: (texts[0] as { id: number }).id }), "[m](./missing.md) [e](/.env) [p](./plan.md#sec)"));
    const asked = texts.find((message) => message["type"] === "doc-links") as { id: number };
    controller.receiveReply({ type: "doc-link-outcomes", id: asked.id, outcomes: [{ state: "not-found" }, { state: "blocked", reason: "protected" }, { state: "opens", kind: "knowledge-document" }] });
    const before = texts.length;
    const missing = controller.linkView("./missing.md");
    if (missing.kind === "internal") missing.activate?.();
    expect(controller.model.linkNote).toBe("This file was not found.");
    const blocked = controller.linkView("/.env");
    if (blocked.kind === "internal") blocked.activate?.();
    expect(controller.model.linkNote).toBe("This file is protected: Studio does not show files of this kind.");
    expect(texts.length, "nothing was sent for a broken or a blocked link").toBe(before);
    const opens = controller.linkView("./plan.md#sec");
    if (opens.kind === "internal") opens.activate?.();
    await Promise.resolve();
    expect(texts.at(-1)).toMatchObject({ type: "doc-open", path: "knowledge/plan.md" });
  });

  it("opening a document by a link whose section does not exist opens it at the top and says the section was not found", async () => {
    const { controller, texts } = make();
    await controller.open({ path: "knowledge/b.md", anchor: "no-such-section" }, { push: true });
    controller.receiveFrame(frame(header({ id: (texts[0] as { id: number }).id, path: "knowledge/b.md" }), "# Top\n\ntext"));
    expect(controller.model).toMatchObject({ phase: "open", anchor: undefined, anchorMissing: true });
  });

  // Plan §7 (FR-042, AC-054): the cross-document section check reads at most 16 documents and, together, at most 4 MiB.
  const MIB = 1024 * 1024;

  it("reads sixteen target documents to check their sections and not the seventeenth (the bound and one beyond)", async () => {
    for (const count of [16, 17]) {
      const { controller, texts } = make();
      await controller.open({ path: "knowledge/a.md" }, { push: true });
      const links = Array.from({ length: count }, (_unused, index) => `[d${String(index)}](./d${String(index)}.md#there)`).join(" ");
      controller.receiveFrame(frame(header({ id: (texts[0] as { id: number }).id }), links));
      const asked = texts.find((message) => message["type"] === "doc-links") as { id: number };
      controller.receiveReply({ type: "doc-link-outcomes", id: asked.id, outcomes: Array.from({ length: count }, () => ({ state: "opens", kind: "knowledge-document" as const })) });
      const probes = texts.filter((message) => message["type"] === "doc-open" && message["id"] !== (texts[0] as { id: number }).id);
      expect(probes, `${String(count)} links`).toHaveLength(16);
    }
  });

  it("uses the answers of target documents up to 4 MiB together, and ignores those beyond (the bound and one beyond)", async () => {
    for (const [extra, marked] of [[0, true], [1, false]] as const) {
      const { controller, texts } = make();
      await controller.open({ path: "knowledge/a.md" }, { push: true });
      controller.receiveFrame(frame(header({ id: (texts[0] as { id: number }).id }), "[one](./one.md#nope) [two](./two.md#nope)"));
      const asked = texts.find((message) => message["type"] === "doc-links") as { id: number };
      controller.receiveReply({ type: "doc-link-outcomes", id: asked.id, outcomes: [{ state: "opens", kind: "knowledge-document" }, { state: "opens", kind: "knowledge-document" }] });
      const [one, two] = texts.filter((message) => message["type"] === "doc-open").slice(-2) as Array<{ id: number; path: string }>;
      const filler = (bytes: number): string => `# There\n\n${"x".repeat(bytes - 9)}`;
      controller.receiveFrame(frame(header({ id: (one as { id: number }).id, path: "knowledge/one.md" }), filler(2 * MIB)));
      controller.receiveFrame(frame(header({ id: (two as { id: number }).id, path: "knowledge/two.md" }), filler(2 * MIB + extra)));
      expect(controller.linkView("./one.md#nope"), "the first 2 MiB is within the bound").toMatchObject({ state: "broken" });
      const view = controller.linkView("./two.md#nope");
      expect(view.kind === "internal" && view.state === "broken", `a second document that brings the total to 4 MiB + ${String(extra)}`).toBe(marked);
    }
  });
});
