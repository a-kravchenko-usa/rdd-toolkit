import { createProjectDocuments } from "@rdd-toolkit/core";
import type { DocumentSeams, ProjectDocuments } from "@rdd-toolkit/core";
import { DocumentConnection } from "./connection.js";
import type { DocumentTransport } from "./connection.js";
import { resolveDocumentLimits } from "./limits.js";
import type { DocumentLimits, DocumentTuning } from "./limits.js";
import { DocumentService } from "./service.js";
import type { Archive } from "./service.js";
import { Settings } from "./settings.js";

export { DocumentService } from "./service.js";
export type { Archive } from "./service.js";
export type { DocumentLimits, DocumentTuning } from "./limits.js";

/** Test seams of the documents (Story v2/005). The shipped command passes none. */
export interface DocumentHooks {
  /** Core's hold points and injected failures (never set by the shipped command). */
  core?: DocumentSeams;
  /** Lowers bounds so that a test need not produce the real volume. */
  tuning?: DocumentTuning;
  /** Gives a test the documents of the instance once they exist. */
  control?: (documents: Documents) => void;
  /** Hold points around the archive's check of a write (never set by the shipped command). */
  archive?: NonNullable<Archive["hold"]>;
}

/** The instance's document surface: the service, its bounds, and what ends with the instance (plan §2.4). */
export class Documents {
  readonly service: DocumentService;
  /** The theme setting (Story v2/005, slice 10): read once at start, written only by the user's explicit choice. */
  readonly settings: Settings;
  readonly limits: DocumentLimits;
  /** Why document access is unavailable on this platform (`undefined` when it works). */
  readonly unavailable: string | undefined;
  readonly #core: ProjectDocuments | undefined;

  constructor(root: string, hooks: DocumentHooks | undefined, onFault: (code: string) => void, released?: Archive["released"]) {
    this.limits = resolveDocumentLimits(hooks?.tuning);
    const core = createProjectDocuments(root, hooks?.core === undefined ? undefined : { hooks: hooks.core });
    core.onFault(onFault);
    // The working directory comes to rest at the launch-time root (SG-1) as the resource starts.
    const held = core.holdRoot();
    this.unavailable = held.status === "held" ? undefined : held.status === "unsupported" ? "unsupported" : held.code;
    this.#core = held.status === "held" ? core : undefined;
    const hold = hooks?.archive;
    this.service = new DocumentService(this.#core, this.limits, released === undefined ? undefined : { released, ...(hold === undefined ? {} : { hold }) });
    this.settings = new Settings(this.#core, this.service.gate);
  }

  /** Core's contained reader of the project, when document access works here: the working tree's content identities are read through it. */
  reader(): ProjectDocuments | undefined {
    return this.#core;
  }

  /** One connection's handler, created when the connection proves the capability. */
  forConnection(transport: DocumentTransport, now: () => number): DocumentConnection {
    return new DocumentConnection({ service: this.service, settings: this.settings, limits: this.limits, transport, now });
  }

  /** The owned resource's end: new operations answer `stopping`, operations in flight are awaited (bounded by the shutdown), the root is released. */
  async dispose(): Promise<void> {
    this.service.stop();
    // A save in flight is completed or abandoned within a bound (FR-043): before its `rename` it is abandoned and its temporary removed by an ownership
    // check; after it, it is complete. Never waited on past the bound.
    let timer: NodeJS.Timeout | undefined;
    await Promise.race([this.service.drain(), new Promise<void>((resolve) => (timer = setTimeout(resolve, this.limits.drainMs)))]);
    if (timer !== undefined) clearTimeout(timer);
    this.#core?.abandonPendingTemporaries();
    this.#core?.releaseRoot();
  }

  /** The synchronous part for a forced ending: nothing can be awaited. */
  abandonSync(): void {
    this.service.stop();
    this.#core?.abandonPendingTemporaries();
  }
}

export function createDocuments(options: { root: string; hooks?: DocumentHooks | undefined; onFault: (code: string) => void; released?: Archive["released"] }): Documents {
  return new Documents(options.root, options.hooks, options.onFault, options.released);
}
