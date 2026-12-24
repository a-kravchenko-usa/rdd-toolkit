import type { Choice } from "../../shared/theme.js";
import { DEFAULT_CHOICE } from "../../shared/theme.js";
import { readThemeFile, writeThemeFile } from "./file.js";
import { themeState } from "./messages.js";

// Story v3.1/007 (plan, 4.3; FR-019, FR-021): the theme as one instance serves it. It holds no truth of its own: the file is read for the first picture, for a new page and, while at
// least one page is connected, every two seconds, so that a choice made in another project or by another Studio reaches the open pages.

export const POLL_MS = 2_000;

export interface ThemePages {
  broadcast(text: string): void;
  /** Whether any page is connected: with none, nothing is read. */
  connected(): boolean;
}

export class ThemeService {
  /** What the connected pages were last told. */
  #told: Choice | undefined;
  #timer: NodeJS.Timeout | undefined;

  constructor(
    private readonly folder: string,
    private readonly pages: ThemePages,
  ) {}

  /** The remembered choice; `auto` for a missing file and for one that Studio does not recognize. */
  current(): Choice {
    const found = readThemeFile(this.folder);
    return found.status === "own" ? found.theme : DEFAULT_CHOICE;
  }

  #tell(theme: Choice): void {
    this.#told = theme;
    this.pages.broadcast(themeState(theme));
  }

  #look(): void {
    const theme = this.current();
    if (theme !== this.#told) this.#tell(theme);
  }

  /** A page that has just connected; it is already among the connected ones. When the word has changed, the news to all reaches it too. */
  greet(send: (text: string) => void): void {
    const theme = this.current();
    if (theme !== this.#told) this.#tell(theme);
    else send(themeState(theme));
  }

  /** The user's choice: true when it is remembered, and then every page hears of it at once. */
  choose(theme: Choice): boolean {
    const remembered = writeThemeFile(this.folder, theme);
    if (remembered) this.#tell(theme);
    return remembered;
  }

  start(intervalMs: number = POLL_MS): void {
    this.#timer ??= setInterval(() => {
      if (this.pages.connected()) this.#look();
    }, intervalMs);
    this.#timer.unref();
  }

  dispose(): void {
    if (this.#timer !== undefined) clearInterval(this.#timer);
    this.#timer = undefined;
  }
}
