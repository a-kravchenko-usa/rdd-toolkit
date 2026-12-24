// Story v3.1/007 (plan, 4.4): the choice of this page. A choice is shown at once. While its answer is on the way, what the server says is not followed; after "remembered" the page follows the
// server again. A choice that cannot be remembered stays in this page only, with the sentence of FR-020, until a choice is remembered.
import { isChoice, type Choice } from "../../shared/theme.js";

export interface ThemeModel {
  readonly choice: Choice;
  /** Which choice could not be remembered, counted from 1; 0 when the current one is remembered or still on its way. */
  readonly unremembered: number;
}

export class ThemeController {
  model: ThemeModel;
  private failures = 0;
  private sent = 0;
  /** The choice whose answer is awaited. */
  private awaited: number | undefined;
  /** The choice is this page's alone. */
  private own = false;
  private live = false;
  private send: (text: string) => boolean = () => false;

  constructor(
    choice: Choice,
    private readonly changed: () => void,
  ) {
    this.model = { choice, unremembered: 0 };
  }

  connect(send: (text: string) => boolean): void {
    this.send = send;
  }

  /** Whether the page holds a channel on which it has proved the capability. An answer still awaited when it is lost will not come. */
  setLive(live: boolean): void {
    this.live = live;
    if (!live && this.awaited !== undefined) this.keep(this.model.choice);
  }

  choose(choice: Choice): void {
    if (choice === this.model.choice) return;
    const id = ++this.sent;
    if (!this.live || !this.send(JSON.stringify({ type: "theme-set", id, theme: choice }))) return this.keep(choice);
    this.awaited = id;
    this.model = { choice, unremembered: 0 };
    this.changed();
  }

  private keep(choice: Choice): void {
    this.awaited = undefined;
    this.own = true;
    this.model = { choice, unremembered: ++this.failures };
    this.changed();
  }

  receive(message: unknown): void {
    if (typeof message !== "object" || message === null) return;
    const said = message as { type?: unknown; theme?: unknown; id?: unknown; remembered?: unknown };
    if (said.type === "theme-result") {
      // the answer to an earlier choice says nothing about the current one
      if (this.awaited === undefined || said.id !== this.awaited) return;
      if (said.remembered !== true) return this.keep(this.model.choice);
      this.awaited = undefined;
      this.own = false;
    } else if (said.type === "theme-state" && isChoice(said.theme)) {
      if (this.awaited !== undefined || this.own || said.theme === this.model.choice) return;
      this.model = { choice: said.theme, unremembered: 0 };
      this.changed();
    }
  }
}
