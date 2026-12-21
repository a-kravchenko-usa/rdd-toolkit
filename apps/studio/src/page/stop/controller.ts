import { encodeStop, parseStopReply, type StopCounts } from "./protocol.js";

// Story v2.2/005, plan PD-5 (FR-021, FR-022): the page's Stop action, with no browser and no React, so that it is tested alone. Nothing stops without two presses: the first asks what
// would end, the second confirms exactly that. It is the only sender of the Stop messages.

export type StopModel =
  | { readonly phase: "idle" }
  /** Asked; the counts are not here yet. */
  | { readonly phase: "asking" }
  | { readonly phase: "confirming"; readonly counts: StopCounts; readonly ticket: string; readonly changed: boolean; readonly sent: boolean }
  /** The server accepted: the instance is ending. */
  | { readonly phase: "stopping" };

export const initialStop: StopModel = { phase: "idle" };

export class StopController {
  #model: StopModel = initialStop;
  #live = false;
  /** Requests whose answer has not arrived: the answer to an earlier, abandoned question is not the answer to this one. */
  #awaiting = 0;

  constructor(private readonly deps: { send(text: string): boolean; changed(): void }) {}

  get model(): StopModel {
    return this.#model;
  }

  /** Whether this page can stop Studio: connected, and holding the capability. */
  get available(): boolean {
    return this.#live;
  }

  setLive(live: boolean): void {
    if (live === this.#live) return;
    this.#live = live;
    if (!live) {
      this.#awaiting = 0;
      this.#model = initialStop;
    }
    this.deps.changed();
  }

  open(): void {
    if (!this.#live || this.#model.phase !== "idle") return;
    if (!this.deps.send(encodeStop({ type: "studio-stop-ask" }))) return;
    this.#awaiting += 1;
    this.#set({ phase: "asking" });
  }

  confirm(): void {
    const model = this.#model;
    if (model.phase !== "confirming" || model.sent) return;
    if (!this.deps.send(encodeStop({ type: "studio-stop", ticket: model.ticket }))) return;
    this.#awaiting += 1;
    this.#set({ ...model, sent: true });
  }

  cancel(): void {
    const model = this.#model;
    // a confirmation that was sent cannot be taken back
    if (model.phase === "asking" || (model.phase === "confirming" && !model.sent)) this.#set(initialStop);
  }

  receive(value: unknown): void {
    const reply = parseStopReply(value);
    if (reply === undefined) return;
    if (reply.type === "studio-stop-accepted") return this.#set({ phase: "stopping" });
    this.#awaiting = Math.max(0, this.#awaiting - 1);
    const model = this.#model;
    if (this.#awaiting > 0 || model.phase === "idle" || model.phase === "stopping") return;
    const { terminals, agents, busy, ticket } = reply;
    // a second summary while the question is open means what runs is not what the user saw
    this.#set({ phase: "confirming", counts: { terminals, agents, busy }, ticket, changed: model.phase === "confirming", sent: false });
  }

  #set(model: StopModel): void {
    this.#model = model;
    this.deps.changed();
  }
}
