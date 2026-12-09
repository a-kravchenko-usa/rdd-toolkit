import { LOCAL_SETTINGS_PATH } from "@rdd-toolkit/core";
import type { ProjectDocuments } from "@rdd-toolkit/core";
import { DEFAULT_THEME, isTheme } from "../../shared/theme.js";
import type { Theme } from "../../shared/theme.js";
import type { ContentGate } from "./service.js";

// Story v2/005, plan §2.2, §3, E-8 (FR-036 to FR-038, PD-6c; AC-045 to AC-049): the settings file `.rdd/local.json`, owned by the Toolkit and holding the theme at
// `studio.theme` (`light`, `dark` or `system`). It is read ONCE at start (a hand edit applies at the next launch); a missing file means `system`. A write is serialized, reads
// the file afresh, MERGES (every property the user or another tool put there survives), and goes through Core's conditional replacement (or conditional creation when the
// file is absent); a concurrent change is retried once. A file that is unreadable or INVALID is NEVER overwritten: the choice then applies for the instance and the page says
// it could not be remembered. No ignore file or version-control file is ever created or edited, and no credential or document content is ever in the file.

const MAX_SETTINGS_BYTES = 64 * 1024;

export type SettingsResult = { readonly remembered: true } | { readonly remembered: false; readonly reason: "invalid" | "cannot-write" };

type Parsed = { readonly status: "absent" } | { readonly status: "valid"; readonly value: Record<string, unknown>; readonly sha256: string } | { readonly status: "unusable" };

export class Settings {
  #theme: Theme = DEFAULT_THEME;
  #chain: Promise<unknown> = Promise.resolve();

  constructor(
    private readonly core: ProjectDocuments | undefined,
    private readonly gate: ContentGate,
  ) {}

  /** The instance's current theme: what the first paint is served in. */
  get theme(): Theme {
    return this.#theme;
  }

  async #read(): Promise<Parsed> {
    const core = this.core;
    if (core === undefined) return { status: "unusable" };
    const read = await core.readExact(LOCAL_SETTINGS_PATH, { maxBytes: MAX_SETTINGS_BYTES });
    if (read.status === "absent") return { status: "absent" };
    if (read.status !== "read") return { status: "unusable" };
    try {
      const value: unknown = JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(read.bytes));
      if (typeof value !== "object" || value === null || Array.isArray(value)) return { status: "unusable" };
      return { status: "valid", value: value as Record<string, unknown>, sha256: read.sha256 };
    } catch {
      return { status: "unusable" };
    }
  }

  /** Reads the stored theme once, at start. An absent, unreadable, invalid or unrecognized file means `system` for this instance and is never touched. */
  async load(): Promise<void> {
    const parsed = await this.#read();
    if (parsed.status !== "valid") return;
    const studio = parsed.value["studio"];
    const theme = typeof studio === "object" && studio !== null ? (studio as Record<string, unknown>)["theme"] : undefined;
    if (isTheme(theme)) this.#theme = theme;
  }

  /** The user's choice: it applies to the instance at once; whether it was remembered is the answer. */
  set(theme: Theme): Promise<SettingsResult> {
    this.#theme = theme;
    const run = this.#chain.then(() => this.#write(theme));
    this.#chain = run.catch(() => undefined);
    return run;
  }

  async #write(theme: Theme): Promise<SettingsResult> {
    const core = this.core;
    if (core === undefined) return { remembered: false, reason: "cannot-write" };
    const outcome = await this.gate.run(0, async (): Promise<SettingsResult> => {
      for (let attempt = 0; attempt < 2; attempt++) {
        const parsed = await this.#read();
        if (parsed.status === "unusable") return { remembered: false, reason: "invalid" };
        const base = parsed.status === "valid" ? parsed.value : {};
        const studio = base["studio"];
        if (studio !== undefined && (typeof studio !== "object" || studio === null || Array.isArray(studio))) return { remembered: false, reason: "invalid" };
        const merged = { ...base, studio: { ...(studio as Record<string, unknown> | undefined), theme } };
        const bytes = new TextEncoder().encode(`${JSON.stringify(merged, null, 2)}\n`);
        const result = parsed.status === "valid" ? await core.replaceIfUnchanged(LOCAL_SETTINGS_PATH, bytes, parsed.sha256, { maxBytes: MAX_SETTINGS_BYTES }) : await core.createIfAbsent(LOCAL_SETTINGS_PATH, bytes);
        if (result.status === "replaced" || result.status === "already" || result.status === "created" || result.status === "published-unconfirmed") return { remembered: true };
        // A concurrent change (the file changed or appeared between the read and the write): read afresh and try once more.
        if (result.status === "changed" || result.status === "exists") continue;
        return { remembered: false, reason: "cannot-write" };
      }
      return { remembered: false, reason: "cannot-write" };
    });
    return outcome === "busy" ? { remembered: false, reason: "cannot-write" } : outcome;
  }
}
