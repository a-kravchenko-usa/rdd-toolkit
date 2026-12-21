import { ICON_BYTES, type IconChoice } from "../../shared/launcher.js";
import { encodeLauncher, iconFrames, parseIconFrame, parseLauncherReply, type LauncherOperation, type LauncherRequest, type LauncherView } from "./protocol.js";
import { CHANGE_FAILED, FAILED, ICON_REFUSAL, PICTURE_UNREADABLE, changeRefusal, doneWords, made, pictureInfo, refusalWords } from "./words.js";

// Story v2.2/005: the page's launcher, with no browser and no React, so that it is tested alone. It is the only sender of the launcher's messages. Nothing is written until Create.

export type LauncherPanel = "closed" | "create" | "info" | "why";

export interface LauncherModel {
  /** Absent until the server says it: the object is not on the page before. */
  readonly view?: LauncherView;
  readonly panel: LauncherPanel;
  /** A creation was asked for and has not been answered. */
  readonly sending: boolean;
  /** Why the last attempt made nothing, shown in the creation interface. */
  readonly refusal?: string;
  /** What to announce. */
  readonly announce: string;
  /** Counts the launchers made while this page looked: each makes the object's icon arrive. */
  readonly arrivals: number;
  /** The last change that was made, said in the management interface. */
  readonly notice?: string;
  /** The creation interface is open to create again where a launcher needs attention. */
  readonly again: boolean;
  /** An image is on its way to Studio. */
  readonly uploading: boolean;
  /** The image Studio accepted, to choose as the icon. */
  readonly upload?: { readonly picture: ImageBitmap; readonly info: string };
  /** Why the chosen image was not taken. */
  readonly iconRefusal?: string;
  /** The picture of the uploaded icon of the launcher that exists. */
  readonly picture?: ImageBitmap;
}

export const initialLauncher: LauncherModel = { panel: "closed", sending: false, announce: "", arrivals: 0, again: false, uploading: false };

/** A chosen file as the upload needs it (a browser `File` is one). */
export interface IconFile {
  readonly name: string;
  readonly size: number;
  arrayBuffer(): Promise<ArrayBuffer>;
}

export interface LauncherDeps {
  send(text: string): boolean;
  /** Sends a binary frame of an icon; false when the channel is not open. */
  sendBinary(data: Uint8Array): boolean;
  /** The picture of an image's bytes, to draw; `undefined` when it cannot be decoded. */
  picture(bytes: Uint8Array): Promise<ImageBitmap | undefined>;
  changed(): void;
}

const without = <T extends object, K extends keyof T>(value: T, key: K): Omit<T, K> => Object.fromEntries(Object.entries(value).filter(([name]) => name !== key)) as Omit<T, K>;

export class LauncherController {
  #model: LauncherModel = initialLauncher;
  #live = false;
  #name = "";
  /** The file on its way, until Studio answers. */
  #sent: { readonly name: string; readonly bytes: Uint8Array } | undefined;
  #choices = 0;
  #receiving: { readonly expected: number; readonly pieces: Uint8Array[]; length: number } | undefined;

  constructor(private readonly deps: LauncherDeps) {}

  get model(): LauncherModel {
    return this.#model;
  }

  setLive(live: boolean): void {
    if (live === this.#live) return;
    this.#live = live;
    // a page that lost the channel or the capability shows nothing it cannot verify
    if (!live) {
      this.#sent = undefined;
      this.#receiving = undefined;
      this.#choices += 1;
      this.#set({ ...initialLauncher, arrivals: this.#model.arrivals });
    }
  }

  press(): void {
    const view = this.#model.view;
    if (!this.#live || view === undefined || view.state === "working") return;
    if (view.state === "none") return this.#set(this.#cleared("create"));
    if (view.state === "unavailable") return this.#set(this.#cleared("why"));
    // management reads the launcher again as it opens
    this.deps.send(encodeLauncher({ type: "launcher-look" }));
    this.#set(this.#cleared("info"));
  }

  #cleared(panel: LauncherPanel): LauncherModel {
    return { ...without(without(this.#model, "refusal"), "notice"), panel, again: false };
  }

  close(): void {
    // an image chosen for a launcher that is not made is given up
    if (this.#model.panel === "create" && !this.#model.sending && (this.#model.uploading || this.#model.upload !== undefined)) {
      this.deps.send(encodeLauncher({ type: "launcher-icon-cancel" }));
      this.#sent = undefined;
      this.#choices += 1;
      return this.#set({ ...without(without(this.#cleared("closed"), "upload"), "iconRefusal"), uploading: false });
    }
    this.#set(without(this.#cleared("closed"), "iconRefusal"));
  }

  /** Sends a chosen image to Studio, which judges it from its bytes. */
  async choose(file: IconFile): Promise<void> {
    if (!this.#live || this.#model.sending) return;
    const choice = ++this.#choices;
    this.#sent = undefined;
    const refuse = (words: string): void => this.#set({ ...without(without(this.#model, "upload"), "iconRefusal"), uploading: false, iconRefusal: words, announce: words });
    if (file.size > ICON_BYTES) return refuse(ICON_REFUSAL["too-many-bytes"]);
    this.#set({ ...without(without(this.#model, "upload"), "iconRefusal"), uploading: true });
    const bytes = new Uint8Array(await file.arrayBuffer());
    if (choice !== this.#choices) return;
    if (bytes.length === 0) return refuse(ICON_REFUSAL["not-png"]);
    if (!this.deps.send(encodeLauncher({ type: "launcher-icon-begin", bytes: bytes.length }))) return refuse(PICTURE_UNREADABLE);
    for (const frame of iconFrames(bytes)) this.deps.sendBinary(frame);
    this.deps.send(encodeLauncher({ type: "launcher-icon-end" }));
    this.#sent = { name: file.name, bytes };
  }

  create(name: string, icon: IconChoice): void {
    if (!this.#live || this.#model.sending || this.#model.uploading) return;
    const again = this.#model.again;
    if (!this.deps.send(encodeLauncher({ type: again ? "launcher-create-again" : "launcher-create", name, icon }))) return;
    this.#name = name.trim();
    this.#set({ ...this.#cleared(this.#model.panel), again, sending: true, announce: "" });
  }

  /** Opens the creation interface to make the launcher again; its record is given up only when the new one is asked for. */
  createAgain(): void {
    if (!this.#live || this.#model.sending || this.#model.view?.state !== "attention") return;
    this.#set({ ...this.#cleared("create"), again: true });
  }

  #change(request: LauncherRequest, name = this.#model.view?.name ?? ""): void {
    if (!this.#live || this.#model.sending || this.#model.uploading) return;
    if (!this.deps.send(encodeLauncher(request))) return;
    this.#name = name;
    this.#set({ ...this.#cleared(this.#model.panel), sending: true, announce: "" });
  }

  renameTo(name: string): void {
    this.#change({ type: "launcher-rename", name }, name.trim());
  }
  changeIcon(icon: IconChoice): void {
    this.#change({ type: "launcher-change-icon", icon });
  }
  reveal(): void {
    this.#change({ type: "launcher-reveal" });
  }
  repair(): void {
    this.#change({ type: "launcher-repair" });
  }
  forget(): void {
    this.#change({ type: "launcher-forget" });
  }
  /** Sent only from the confirmation. */
  remove(): void {
    this.#change({ type: "launcher-remove", confirmed: true });
  }

  #answered(operation: LauncherOperation, outcome: "done" | "refused" | "failed", reason: string | undefined, detail: "removed" | "left" | "missing" | undefined, madeFolder: boolean): void {
    const place = this.#model.view?.place ?? "";
    const creating = operation === "create" || operation === "create-again";
    if (outcome !== "done") {
      const words = creating ? (outcome === "failed" ? FAILED : refusalWords(reason, place)) : outcome === "failed" ? CHANGE_FAILED : changeRefusal(reason, place);
      return this.#set({ ...without(this.#model, "notice"), sending: false, refusal: words, announce: words });
    }
    // the image that was accepted has been used
    const used = creating || operation === "change-icon" ? without(this.#model, "upload") : this.#model;
    if (creating) {
      const words = made(this.#name, place, madeFolder);
      return this.#set({ ...without(used, "refusal"), panel: "closed", again: false, sending: false, announce: words, arrivals: this.#model.arrivals + 1 });
    }
    const words = doneWords(operation, { name: this.#name, place, detail });
    const gone = operation === "forget" || operation === "remove";
    this.#set({ ...without(used, "refusal"), ...(gone ? { panel: "closed" as const } : { notice: words }), sending: false, announce: words });
  }

  receive(value: unknown): void {
    const reply = parseLauncherReply(value);
    if (reply === undefined) return;
    if (reply.type === "launcher-state") {
      const view = without(reply, "type");
      // a picture is of an uploaded icon: with any other icon, or none, there is none
      return this.#set({ ...(view.icon?.kind === "upload" || view.state === "working" ? this.#model : without(this.#model, "picture")), view });
    }
    if (reply.type === "launcher-icon-data") {
      this.#receiving = { expected: reply.bytes, pieces: [], length: 0 };
      return;
    }
    if (reply.type === "launcher-icon-result") return void this.#judged(reply);
    this.#answered(reply.operation, reply.outcome, reply.reason, reply.detail, reply.madeFolder === true);
  }

  /** Studio's verdict on the image that was sent. */
  async #judged(reply: { readonly outcome: "accepted" | "refused"; readonly reason?: keyof typeof ICON_REFUSAL; readonly side?: number; readonly bytes?: number }): Promise<void> {
    const sent = this.#sent;
    const choice = this.#choices;
    this.#sent = undefined;
    if (sent === undefined) return;
    const refuse = (words: string): void => this.#set({ ...this.#model, uploading: false, iconRefusal: words, announce: words });
    if (reply.outcome === "refused") return refuse(ICON_REFUSAL[reply.reason ?? "incomplete"]);
    const picture = await this.deps.picture(sent.bytes);
    if (choice !== this.#choices) return;
    if (picture === undefined) return refuse(PICTURE_UNREADABLE);
    this.#set({ ...this.#model, uploading: false, upload: { picture, info: pictureInfo(sent.name, reply.side ?? picture.width, reply.bytes ?? sent.bytes.length) } });
  }

  /** A binary frame of the server: a piece of the launcher's icon. */
  receiveFrame(data: ArrayBuffer | Uint8Array): void {
    const piece = parseIconFrame(data);
    const receiving = this.#receiving;
    if (piece === undefined || receiving === undefined) return;
    receiving.pieces.push(piece.slice());
    receiving.length += piece.length;
    if (receiving.length < receiving.expected) return;
    this.#receiving = undefined;
    const bytes = new Uint8Array(receiving.length);
    let at = 0;
    for (const part of receiving.pieces) {
      bytes.set(part, at);
      at += part.length;
    }
    void this.deps.picture(bytes).then((picture) => {
      if (picture !== undefined && this.#live) this.#set({ ...this.#model, picture });
    });
  }

  #set(model: LauncherModel): void {
    this.#model = model;
    this.deps.changed();
  }
}
