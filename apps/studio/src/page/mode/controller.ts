import { DEFAULT_MODE, isMode, type Mode } from "../../shared/mode.js";

// Story v3.2/002 (plan 4.5; FR-003, FR-005, FR-008): the presentation of this page. A switch is shown at once and waits for no answer, also without a connection. Nothing the server says changes it:
// it can only say that the choice will not last.

export interface ModeModel {
  readonly mode: Mode;
  /** Which choice could not be remembered, counted from 1; 0 when the current one is remembered or still on its way. */
  readonly unremembered: number;
}

/** The mode the server served the page in; the world when it says nothing readable. */
export function modeOfPage(): Mode {
  const said = globalThis.document?.body?.dataset["mode"];
  return isMode(said) ? said : DEFAULT_MODE;
}

export class ModeController {
  model: ModeModel;
  private failures = 0;
  private sent = 0;
  /** The choice whose answer is awaited. */
  private awaited: number | undefined;
  private live = false;
  private send: (text: string) => boolean = () => false;

  constructor(
    mode: Mode,
    private readonly changed: () => void,
  ) {
    this.model = { mode, unremembered: 0 };
  }

  connect(send: (text: string) => boolean): void {
    this.send = send;
  }

  /** Whether the page holds a channel on which it has proved the capability. An answer still awaited when it is lost will not come. */
  setLive(live: boolean): void {
    this.live = live;
    if (!live && this.awaited !== undefined) this.forgotten();
  }

  switchTo(mode: Mode): void {
    if (mode === this.model.mode) return;
    const id = ++this.sent;
    this.awaited = undefined;
    this.model = { mode, unremembered: 0 };
    if (this.live && this.send(JSON.stringify({ type: "mode-set", id, mode }))) {
      this.awaited = id;
      this.changed();
    } else this.forgotten();
  }

  private forgotten(): void {
    this.awaited = undefined;
    this.model = { ...this.model, unremembered: ++this.failures };
    this.changed();
  }

  receive(message: unknown): void {
    if (typeof message !== "object" || message === null) return;
    const said = message as { type?: unknown; id?: unknown; remembered?: unknown };
    // the answer to an earlier choice says nothing about the current one
    if (said.type !== "mode-result" || this.awaited === undefined || said.id !== this.awaited) return;
    if (said.remembered === true) this.awaited = undefined;
    else this.forgotten();
  }
}
