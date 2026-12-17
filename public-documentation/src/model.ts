// Provenance: ported verbatim from RDD Toolkit Landing, apps/landing/docs/model.ts at commit
// e0f52e4c8646a86df7cbeab89f2922e80179ce61 (source SHA-256 5373840a401215efa9768588202e3b719906cecb2d7476806a67b7fbf859bf0c).
// Ported into the Toolkit under the MIT license on the Product Owner's authorization of 2026-12-16 (Story v3/004,
// plan PL-2). Landing declares no license file at that commit; both repositories have the same owner. No change below
// this header, so navigation is derived exactly as Landing derives it.
//
// The Documentation model: everything navigation needs, derived from one hierarchy definition.
// Pure. This is the only place that decides URLs, order, trails, neighbors, titles and indexability.

export interface PageEntry {
  kind: "page";
  slug: string;
  /** Navigation label and page heading. */
  title: string;
  description: string;
  written: boolean;
  /** Short availability label shown with an unwritten page's status notice. */
  status?: string;
}

export interface SectionEntry {
  kind: "section";
  slug: string;
  label: string;
  /** Description of the section's own URL: of its overview page, or of the produced index. */
  description: string;
  /** An authored page at the section's own URL. Without one, a listing is produced there. */
  overview?: { title: string; written: boolean; status?: string };
  children: readonly Entry[];
}

export type Entry = PageEntry | SectionEntry;

export interface HomeEntry {
  title: string;
  description: string;
  methodologyVersion: string;
  readers: readonly { who: string; what: string; href: string }[];
}

export interface Hierarchy {
  siteName: string;
  home: HomeEntry;
  groups: readonly SectionEntry[];
}

export type NavNode =
  | { kind: "page"; url: string; label: string; description: string; written: boolean }
  | {
      kind: "section";
      url: string;
      label: string;
      description: string;
      /** Whether an authored page lives at `url`. It is then also the first of `children`. */
      hasOverview: boolean;
      children: readonly NavNode[];
    };

export interface Crumb {
  url: string;
  label: string;
}

export interface Neighbor {
  url: string;
  label: string;
  /** Label of the section the page is in, so that a repeated label such as Overview is unambiguous. */
  section: string;
}

interface DocBase {
  url: string;
  /** Path segments below the Documentation root. */
  slug: readonly string[];
  /** Page heading and navigation label. */
  label: string;
  description: string;
  /** The emitted <title>. */
  documentTitle: string;
  indexable: boolean;
  /** Breadcrumbs, the current page last. Empty on the home page. */
  trail: readonly Crumb[];
}

export type DocPage =
  | (DocBase & { kind: "home" })
  | (DocBase & { kind: "index"; children: readonly NavNode[] })
  | (DocBase & {
      kind: "page";
      written: boolean;
      status: string | null;
      /** Content file, relative to the content root. */
      file: string;
      previous: Neighbor | null;
      next: Neighbor | null;
    });

export interface DocsModel {
  root: string;
  home: HomeEntry;
  tree: readonly NavNode[];
  /** Every Documentation URL: home, produced indexes and authored pages. */
  pages: readonly DocPage[];
  /** The reading order: authored pages only. */
  order: readonly string[];
}

export const root = "/docs/";

const urlOf = (slug: readonly string[]): string => root + slug.map((part) => `${part}/`).join("");

export function buildModel(hierarchy: Hierarchy): DocsModel {
  const { siteName, home } = hierarchy;
  const titleOf = (...parts: string[]): string => [...parts, siteName].join(" · ");
  const pages: DocPage[] = [];
  const ordered: { page: DocPage & { kind: "page" }; section: string }[] = [];

  const walk = (
    entry: Entry,
    parentSlug: readonly string[],
    trail: readonly Crumb[],
    sectionLabel: string,
  ): { node: NavNode; written: boolean } => {
    const slug = [...parentSlug, entry.slug];
    const url = urlOf(slug);

    const authored = (
      info: { title: string; written: boolean; status?: string | undefined },
      description: string,
      file: string,
      crumbs: readonly Crumb[],
      section: string,
    ): NavNode => {
      const page: DocPage & { kind: "page" } = {
        kind: "page",
        url,
        slug,
        label: info.title,
        description,
        documentTitle: titleOf(info.title, section),
        indexable: info.written,
        trail: [...crumbs, { url, label: info.title }],
        written: info.written,
        status: info.status ?? null,
        file,
        previous: null,
        next: null,
      };
      pages.push(page);
      ordered.push({ page, section });
      return { kind: "page", url, label: info.title, description, written: info.written };
    };

    if (entry.kind === "page") {
      const node = authored(entry, entry.description, `${slug.join("/")}.md`, trail, sectionLabel);
      return { node, written: entry.written };
    }

    const crumb = { url, label: entry.label };
    const inside = [...trail, crumb];
    const at = pages.length;
    const children: NavNode[] = [];
    let written = false;
    if (entry.overview) {
      children.push(authored(entry.overview, entry.description, `${slug.join("/")}/index.md`, inside, entry.label));
      written = entry.overview.written;
    }
    for (const child of entry.children) {
      const result = walk(child, slug, inside, entry.label);
      children.push(result.node);
      written ||= result.written;
    }
    if (!entry.overview) {
      pages.splice(at, 0, {
        kind: "index",
        url,
        slug,
        label: entry.label,
        description: entry.description,
        documentTitle: titleOf(entry.label, sectionLabel),
        indexable: written,
        trail: inside,
        children,
      });
    }
    return {
      node: {
        kind: "section",
        url,
        label: entry.label,
        description: entry.description,
        hasOverview: entry.overview !== undefined,
        children,
      },
      written,
    };
  };

  pages.push({
    kind: "home",
    url: root,
    slug: [],
    label: home.title,
    description: home.description,
    documentTitle: titleOf(home.title),
    indexable: true,
    trail: [],
  });

  const rootCrumb = { url: root, label: home.title };
  const tree = hierarchy.groups.map((group) => walk(group, [], [rootCrumb], home.title).node);

  const neighbor = (at: number): Neighbor | null => {
    const found = ordered[at];
    return found ? { url: found.page.url, label: found.page.label, section: found.section } : null;
  };
  ordered.forEach(({ page }, at) => {
    page.previous = neighbor(at - 1);
    page.next = neighbor(at + 1);
  });

  return { root, home, tree, pages, order: ordered.map(({ page }) => page.url) };
}
