import type { ImageFormat, ImageRefusal } from "../../shared/documents.js";
import type { Block, ImageInline, ImageView, Inline } from "@rdd-toolkit/presentation/preview";
import { resolveLink } from "./paths.js";

// Story v2.4/005, plan §5 (FR-001, FR-003, FR-007, FR-010 to FR-012; NFR-004; BR-006, BR-007): the images of ONE open document: which the Preview names, what is known
// of each, the bounds of one window and the words of each reason. Pure: nothing here sends or renders. What has arrived is kept while the document stays open and
// names it, so that going to Source and back reads nothing again; a refused image is asked for again when the Preview shows the text anew. A new open document
// starts empty.

/** One fixed reason per class (FR-010), shown beside the alternative text and the address as the document writes it. */
export const IMAGE_WORDS = {
  "not-found": "Not found",
  outside: "Outside the project",
  symbolic: "Symbolic link",
  protected: "Protected",
  "too-large": "Too large",
  "unsupported-format": "Unsupported format",
  "not-regular": "Not a regular file",
  unreadable: "Unreadable",
  remote: "Remote image",
  "unsupported-address": "Unsupported address",
  unavailable: "Not available now",
} as const;

export type ImageReason = keyof typeof IMAGE_WORDS;

/** What one document window holds of its images, in document order (NFR-004; plan §3.3). Beyond either bound an image is *Too large*. */
export const IMAGE_BOUNDS = { files: 100, bytes: 64 * 1024 * 1024 } as const;

export interface ImageBounds {
  readonly files: number;
  readonly bytes: number;
}

/** The server's classes; a busy or stopping Studio is *not available now*, and an image has no `not-text`. */
const REFUSED: Readonly<Record<ImageRefusal, ImageReason>> = {
  "not-found": "not-found",
  outside: "outside",
  symbolic: "symbolic",
  protected: "protected",
  "too-large": "too-large",
  "unsupported-format": "unsupported-format",
  "not-text": "unsupported-format",
  "not-regular": "not-regular",
  unreadable: "unreadable",
  busy: "unavailable",
  stopping: "unavailable",
};

/** The theme Studio is showing, which chooses a `<picture>`'s variant (FR-007). */
export type Theme = "light" | "dark";

/** The address in use: the variant of the theme Studio shows, else the image's own. */
export const addressOf = (image: ImageInline, theme: Theme): string => image.sources?.[theme] ?? image.target;

/** Every address an image writes, the variants not in use included. */
const addressesOf = (image: ImageInline): string[] => [image.target, image.sources?.light, image.sources?.dark].filter((address) => address !== undefined);

const TYPES: Readonly<Record<ImageFormat, string>> = { png: "image/png", jpeg: "image/jpeg", gif: "image/gif", webp: "image/webp", svg: "image/svg+xml" };

/** The images of a render model, in document order. */
export function imagesOf(blocks: readonly Block[]): ImageInline[] {
  const found: ImageInline[] = [];
  const inlines = (list: readonly Inline[]): void => {
    for (const item of list) {
      if (item.t === "image") found.push(item);
      else if ("c" in item) inlines(item.c);
    }
  };
  const walk = (list: readonly Block[]): void => {
    for (const block of list) {
      if (block.t === "heading" || block.t === "p") inlines(block.c);
      else if (block.t === "quote") walk(block.c);
      else if (block.t === "list") for (const item of block.items) walk(item.c);
      else if (block.t === "table") for (const cell of [...block.head, ...block.rows.flat()]) inlines(cell);
    }
  };
  walk(blocks);
  return found;
}

/** Where an image's address leads: a project file, resolved exactly as a link is (FR-003), or a reason for which nothing is asked. */
export type ImageSource = { readonly path: string } | { readonly reason: ImageReason };

export function imageSource(address: string, fromPath: string): ImageSource {
  const resolved = resolveLink(address, fromPath);
  switch (resolved.kind) {
    case "internal":
      return { path: resolved.path };
    case "external":
      return { reason: "remote" };
    case "outside":
      return { reason: "outside" };
    case "inert":
    case "unsupported":
      return { reason: "unsupported-address" };
  }
}

type Known =
  | { readonly state: "asked"; readonly id: number }
  | { readonly state: "ready"; readonly blob: Blob }
  | { readonly state: "refused"; readonly reason: ImageReason }
  /** Past the bytes one window holds; its size is known when it was read before that was seen. */
  | { readonly state: "over"; readonly size?: number | undefined };

export class DocumentImages {
  /** By project path: an image named several times is read once. */
  readonly #known = new Map<string, Known>();
  /** The files of the variants in use, in document order, as the text was last shown. */
  #order: readonly string[] = [];

  constructor(private readonly bounds: ImageBounds = IMAGE_BOUNDS) {}

  /**
   * The Preview shows a text that names these images, under this theme. What the text no longer names is forgotten; `ask` are the files to request now (of the
   * variants in use, the unknown ones and those refused before), and `dropped` the requests that are no longer wanted.
   */
  show(images: readonly ImageInline[], fromPath: string, theme: Theme): { readonly ask: readonly string[]; readonly dropped: readonly number[] } {
    const paths = (addresses: readonly string[]): Set<string> =>
      new Set(
        addresses.flatMap((address) => {
          const source = imageSource(address, fromPath);
          return "path" in source ? [source.path] : [];
        }),
      );
    // a variant that is not in use is still named: what arrived of it is kept
    const named = paths(images.flatMap(addressesOf));
    const dropped: number[] = [];
    for (const [path, known] of this.#known) {
      if (named.has(path)) continue;
      if (known.state === "asked") dropped.push(known.id);
      this.#known.delete(path);
    }
    this.#order = [...paths(images.map((image) => addressOf(image, theme)))];
    dropped.push(...this.#fit());
    const ask = this.#order.slice(0, this.bounds.files).filter((path) => {
      const known = this.#known.get(path);
      return known === undefined || known.state === "refused";
    });
    return { ask, dropped };
  }

  asked(path: string, id: number): void {
    this.#known.set(path, { state: "asked", id });
  }

  /** The bytes of one file. Returns the requests that are no longer wanted: those of the images that no longer fit. */
  arrived(path: string, format: ImageFormat, bytes: Uint8Array): readonly number[] {
    this.#known.set(path, { state: "ready", blob: new Blob([bytes as BlobPart], { type: TYPES[format] }) });
    return this.#fit();
  }

  refused(path: string, refusal: ImageRefusal | ImageReason): void {
    this.#known.set(path, { state: "refused", reason: Object.hasOwn(REFUSED, refusal) ? REFUSED[refusal as ImageRefusal] : (refusal as ImageReason) });
  }

  /** The channel is gone, or its requests will never be answered: what had not arrived is *Not available now*; what had stays. */
  interrupted(): void {
    for (const [path, known] of this.#known) if (known.state === "asked") this.refused(path, "unavailable");
  }

  /**
   * Holds the window to its bytes, in document order: the first image that no longer fits, and every one after it, is over the bound, and nothing more is read
   * for them. An image that fits again, because an earlier one was removed, becomes unknown and so is asked for. A variant that is not in use gives way first.
   */
  #fit(): number[] {
    const sizeOf = (path: string): number => {
      const known = this.#known.get(path);
      return known?.state === "ready" ? known.blob.size : 0;
    };
    const used = new Set(this.#order);
    let spare = [...this.#known.keys()].filter((path) => !used.has(path)).reduce((sum, path) => sum + sizeOf(path), 0);
    const dropped: number[] = [];
    let total = 0;
    let over = false;
    for (const path of this.#order.slice(0, this.bounds.files)) {
      const known = this.#known.get(path);
      const size = known?.state === "ready" ? known.blob.size : known?.state === "over" ? known.size : undefined;
      if (!over && size !== undefined && total + size > this.bounds.bytes) over = true;
      if (over) {
        if (known?.state === "asked") dropped.push(known.id);
        this.#known.set(path, { state: "over", size });
        continue;
      }
      total += size ?? 0;
      if (known?.state === "over") this.#known.delete(path);
    }
    for (const path of this.#known.keys()) {
      if (total + spare <= this.bounds.bytes) break;
      if (used.has(path)) continue;
      spare -= sizeOf(path);
      this.#known.delete(path);
    }
    return dropped;
  }

  /** What the Preview draws for one image; the same `Blob` for every drawing of an image that has arrived. */
  view(image: ImageInline, fromPath: string, theme: Theme): ImageView {
    const written = addressOf(image, theme);
    // the address is named only when it is a variant's, not the image's own
    const address = written === image.target ? {} : { address: written };
    const source = imageSource(written, fromPath);
    const refused = (reason: ImageReason): ImageView => ({ state: "refused", reason: IMAGE_WORDS[reason], ...address });
    if (!("path" in source)) return refused(source.reason);
    if (this.#order.indexOf(source.path) >= this.bounds.files) return refused("too-large");
    const known = this.#known.get(source.path);
    if (known === undefined || known.state === "asked") return { state: "pending", ...address };
    if (known.state === "ready") return { state: "ready", blob: known.blob, ...address };
    return refused(known.state === "over" ? "too-large" : known.reason);
  }
}
