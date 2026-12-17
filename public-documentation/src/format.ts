// The navigation data of Documentation format version 1 (`documentation.json`; FORMAT.md) and its reading as the
// model's `Hierarchy`. Pure: no filesystem, network or process access.
import { buildModel, type DocsModel, type Entry, type Hierarchy, type PageEntry, type SectionEntry } from "./model.js";

export const formatVersion = 1;

export interface NavigationPage {
  kind: "page";
  slug: string;
  title: string;
  description: string;
  written: boolean;
  status?: string;
}

export interface NavigationSection {
  kind: "section";
  slug: string;
  title: string;
  description: string;
  overview?: { title: string; written: boolean; status?: string };
  children: (NavigationPage | NavigationSection)[];
}

export interface Reader {
  who: string;
  what: string;
  href: string;
}

/** `documentation.json`. */
export interface Documentation {
  formatVersion: number;
  methodologyVersion: string;
  navigation: {
    siteName: string;
    home: { title: string; description: string; readers: Reader[] };
    groups: NavigationSection[];
  };
  /** Each content file and the page it holds, by the page's slug path (an overview by its section's). */
  files: { path: string; page: string }[];
}

function entryOf(entry: NavigationPage | NavigationSection): Entry {
  if (entry.kind === "page") {
    const page: PageEntry = { kind: "page", slug: entry.slug, title: entry.title, description: entry.description, written: entry.written };
    return entry.status === undefined ? page : { ...page, status: entry.status };
  }
  const section: SectionEntry = {
    kind: "section",
    slug: entry.slug,
    label: entry.title,
    description: entry.description,
    children: entry.children.map(entryOf),
  };
  return entry.overview === undefined ? section : { ...section, overview: entry.overview };
}

/** The navigation data as the model's `Hierarchy`, from which `buildModel` derives URLs, order and titles. */
export function hierarchyOf(documentation: Documentation): Hierarchy {
  const { siteName, home, groups } = documentation.navigation;
  return {
    siteName,
    home: { title: home.title, description: home.description, methodologyVersion: documentation.methodologyVersion, readers: home.readers },
    groups: groups.map((group) => entryOf(group) as SectionEntry),
  };
}

/** The derived model of well-formed navigation data. */
export function modelOf(documentation: Documentation): DocsModel {
  return buildModel(hierarchyOf(documentation));
}
