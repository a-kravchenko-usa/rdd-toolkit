/**
 * Story v3.1/008, slice 5 (V5, AC-010): the links of a Markdown text that point into the repository, and whether they lead somewhere.
 * Fenced code and inline code are templates or examples, not links. A web address is not checked.
 */
export interface Link {
  /** The path as written; empty for a link inside the same document. */
  file: string;
  heading: string | undefined;
}

const withoutFences = (text: string): string => text.replace(/^( *)(```+|~~~+)[^\n]*\n[\s\S]*?^ *\2[^\n]*$/gm, "");

export function linksOf(text: string): Link[] {
  const prose = withoutFences(text).replace(/`[^`\n]*`/g, (code) => (code.includes("](") ? "" : code));
  return [...prose.matchAll(/\]\(([^)\s]+)\)/g)]
    .map((match) => match[1] ?? "")
    .filter((target) => !/^[a-z][a-z+.-]*:/i.test(target))
    .map((target) => {
      const [file = "", heading] = target.split("#");
      return { file, heading };
    });
}

/** The identifiers of a document's headings, as GitHub forms them. */
export function headingsOf(text: string): Set<string> {
  const found = new Set<string>();
  const seen = new Map<string, number>();
  for (const match of withoutFences(text).matchAll(/^#{1,6} +(.+?) *#* *$/gm)) {
    const plain = (match[1] ?? "").replace(/\[([^\]]*)\]\([^)]*\)/g, "$1").toLowerCase();
    const base = plain.replace(/[^\p{L}\p{N}\p{M}_ -]/gu, "").replace(/ /g, "-");
    const count = seen.get(base) ?? 0;
    seen.set(base, count + 1);
    found.add(count === 0 ? base : `${base}-${String(count)}`);
  }
  return found;
}

/** Every link that leads nowhere. `read` returns the text of a file relative to the document, `null` for a folder, `undefined` when there is nothing. */
export function brokenLinks(text: string, read: (file: string) => string | null | undefined): string[] {
  const broken: string[] = [];
  for (const { file, heading } of linksOf(text)) {
    const target = file === "" ? text : read(file);
    if (target === undefined) broken.push(`${file}: no such file`);
    else if (heading !== undefined && heading !== "" && (target === null || !headingsOf(target).has(heading))) broken.push(`${file}#${heading}: no such heading`);
  }
  return broken;
}
