import type { LinkOutcome } from "../../shared/documents.js";
import type { Block, Inline } from "@rdd-toolkit/presentation/preview";
import { resolveLink } from "./paths.js";
import { REFUSAL_WORDS } from "./protocol.js";

// Story v2/005, plan §2.3 (FR-032, FR-033; AC-039 to AC-041): the pure logic of links, shared by the controller and by the scenarios' test page client. It finds the
// targets of a rendering, and classifies each link from what is known: its resolution, the server's outcome, the sections found. Nothing here sends or renders.

/** The inline links of a render model, in document order (raw destinations). */
export function targetsOf(blocks: readonly Block[]): string[] {
  const found: string[] = [];
  const inlines = (list: readonly Inline[]): void => {
    for (const item of list) {
      if (item.t === "link") {
        found.push(item.target);
        inlines(item.c);
      } else if ("c" in item) inlines(item.c);
    }
  };
  const walk = (list: readonly Block[]): void => {
    for (const block of list) {
      if ("c" in block && block.t !== "quote") inlines(block.c as readonly Inline[]);
      if (block.t === "quote") walk(block.c);
      if (block.t === "list") for (const item of block.items) walk(item.c);
      if (block.t === "table") for (const cell of [...block.head, ...block.rows.flat()]) inlines(cell);
    }
  };
  walk(blocks);
  return found;
}

/** The distinct project paths of the internal targets other than the document itself, in order of first use. */
export function internalPaths(blocks: readonly Block[], fromPath: string): string[] {
  const paths = new Set<string>();
  for (const target of targetsOf(blocks)) {
    const resolved = resolveLink(target, fromPath);
    if (resolved.kind === "internal" && resolved.path !== fromPath) paths.add(resolved.path);
  }
  return [...paths];
}

/** The target documents whose sections the links name, with those sections, for the documents the server said open. */
export function sectionsWanted(blocks: readonly Block[], fromPath: string, outcomes: ReadonlyMap<string, LinkOutcome>): Map<string, Set<string>> {
  const wanted = new Map<string, Set<string>>();
  for (const target of targetsOf(blocks)) {
    const resolved = resolveLink(target, fromPath);
    if (resolved.kind !== "internal" || resolved.fragment === undefined || resolved.path === fromPath) continue;
    const outcome = outcomes.get(resolved.path);
    if (outcome?.state !== "opens" || (outcome.kind === "knowledge-file" && !resolved.path.endsWith(".md"))) continue;
    if (!resolved.path.endsWith(".md")) continue;
    wanted.set(resolved.path, (wanted.get(resolved.path) ?? new Set()).add(resolved.fragment));
  }
  return wanted;
}

export interface LinkContext {
  readonly fromPath: string;
  /** The anchors of the headings of the document being shown. */
  readonly anchors: ReadonlySet<string>;
  readonly outcomes: ReadonlyMap<string, LinkOutcome>;
  /** `path#fragment` of every section found missing in another document. */
  readonly missingSections: ReadonlySet<string>;
}

export type LinkState = "opens" | "broken" | "blocked" | "not-checked" | "unsupported" | "inert";

export type LinkClass =
  | { readonly kind: "external"; readonly href: string }
  | {
      readonly kind: "internal";
      readonly state: LinkState;
      /** The words shown beside the link. */
      readonly label: string;
      /** The fixed sentence shown when a broken or blocked link is activated; it never navigates and never creates anything. */
      readonly note: string | undefined;
      /** What activating an opening link does: open this path (with this section) or scroll to a section of this document. */
      readonly open: { readonly path: string; readonly anchor: string | undefined } | undefined;
      readonly scrollTo: string | undefined;
    };

type InternalLink = Extract<LinkClass, { kind: "internal" }>;

const plain = (state: LinkState, label: string): InternalLink => ({ kind: "internal", state, label, note: undefined, open: undefined, scrollTo: undefined });

/** How one link is presented (FR-033): its outcome is always visible, never silent, and never by color alone. */
export function classifyLink(target: string, context: LinkContext): LinkClass {
  const resolved = resolveLink(target, context.fromPath);
  switch (resolved.kind) {
    case "external":
      return { kind: "external", href: resolved.href };
    case "inert":
      return plain("inert", "");
    case "unsupported":
      return plain("unsupported", "this form of link is not supported");
    case "outside":
      return { ...plain("blocked", "outside the project"), note: REFUSAL_WORDS.outside };
    case "internal": {
      if (resolved.path === context.fromPath) {
        if (resolved.fragment === undefined) return plain("unsupported", "");
        return context.anchors.has(resolved.fragment)
          ? { ...plain("opens", ""), scrollTo: resolved.fragment }
          : { ...plain("broken", "no such section"), note: "This section was not found in the document." };
      }
      const outcome = context.outcomes.get(resolved.path);
      if (outcome === undefined) return plain("not-checked", "");
      if (outcome.state === "not-found") return { ...plain("broken", "not found"), note: REFUSAL_WORDS["not-found"] };
      if (outcome.state === "blocked") return { ...plain("blocked", REFUSAL_WORDS[outcome.reason].replace(/\.$/, "").toLowerCase()), note: REFUSAL_WORDS[outcome.reason] };
      if (resolved.fragment !== undefined && context.missingSections.has(`${resolved.path}#${resolved.fragment}`)) {
        return { ...plain("broken", "no such section"), note: "This section was not found; the document would open at the top." };
      }
      return { ...plain("opens", ""), open: { path: resolved.path, anchor: resolved.fragment } };
    }
  }
}
