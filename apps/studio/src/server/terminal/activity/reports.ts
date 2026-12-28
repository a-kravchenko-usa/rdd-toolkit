// Story v3.1.1/003, plan 3.3 (FR-002, FR-003, FR-008 to FR-010; NFR-3, NFR-4): a program's own report of its state in the terminal protocol
// OSC 7501 (the Program Status Protocol, revision 0.4). A report is untrusted input: it is held to the protocol's grammar and limits, and only
// the record's name and state are kept. Its texts are checked and thrown away. The one thing ever said back is the fixed answer to the
// question whether the protocol is supported.

export type ReportedState = "idle" | "working" | "done" | "blocked" | "error" | "clear";

export interface Report {
  readonly state: ReportedState;
  /** The record's place in the tree of records, or `""` for the root record. */
  readonly id: string;
}

/** What reached the terminal: a report, or the full reset that removes every record. */
export type ReportEvent = ({ readonly kind: "report" } & Report) | { readonly kind: "reset" };

export type Parsed = ({ readonly kind: "report" } & Report) | { readonly kind: "question" };

/** What several records say together. */
export type Summary = { readonly state: "working" } | { readonly state: "waiting" } | { readonly state: "finished"; readonly failed: boolean };

/** The whole sequence may hold 4,096 bytes; its introducer and terminator are not part of the body. */
const BODY_BYTES = 4096 - 8;
const KEY_BYTES = 16;
const APP_BYTES = 32;
const ID_BYTES = 128;
/** Encoded and decoded limits of the two texts. */
const TEXT_LIMITS: Readonly<Record<string, readonly [number, number]>> = { msg: [2732, 2048], title: [256, 192] };
const STATES: ReadonlySet<string> = new Set(["idle", "working", "done", "blocked", "error", "clear"]);
const KEY = /^[a-z]+$/;
const VALUE = /^[A-Za-z0-9_.,+/=-]*$/;
const ID = /^[A-Za-z0-9_.+-]{1,32}(\/[A-Za-z0-9_.+-]{1,32}){0,7}$/;
const BASE64 = /^[A-Za-z0-9+/]*={0,2}$/;
const CONTROL = /\p{Cc}/u;

/** Records kept for one terminal; the least recently updated is dropped for a new one. */
export const MAX_RECORDS = 64;

export const SUPPORT_ANSWER = "\x1b]7501;?:states=idle,working,done,blocked,error:kinds=permission,question,auth\x1b\\";

/** Whether a text is what the protocol allows: base64 of UTF-8 within the limits, with no control character. */
function isText(encoded: string, [encodedLimit, decodedLimit]: readonly [number, number]): boolean {
  if (encoded.length > encodedLimit || !BASE64.test(encoded) || encoded.length % 4 === 1 || (encoded.endsWith("=") && encoded.length % 4 !== 0)) return false;
  const bytes = Buffer.from(encoded, "base64");
  if (bytes.length > decodedLimit) return false;
  try {
    return !CONTROL.test(new TextDecoder("utf-8", { fatal: true }).decode(bytes));
  } catch {
    return false;
  }
}

/** Reads what stands between `OSC 7501 ;` and the terminator; `undefined` for anything that changes nothing. */
export function parseReport(body: string): Parsed | undefined {
  if (body.length > BODY_BYTES || Buffer.byteLength(body) > BODY_BYTES) return undefined;
  if (body.trim() === "?") return { kind: "question" };
  const pairs = new Map<string, string>();
  for (const pair of body.split(":")) {
    const equals = pair.indexOf("=");
    if (equals < 0) continue;
    const key = pair.slice(0, equals).trim();
    const value = pair.slice(equals + 1).trim();
    if (key.length > KEY_BYTES) return undefined;
    // A malformed pair is skipped; a malformed `id` is not, or it would fall back to the root record and overwrite it
    if (!KEY.test(key) || (key !== "id" && !VALUE.test(value))) continue;
    pairs.set(key, value);
  }
  const state = pairs.get("state");
  if (state === undefined || !STATES.has(state)) return undefined;
  const id = pairs.get("id");
  if (id !== undefined && (id.length > ID_BYTES || !ID.test(id))) return undefined;
  if ((pairs.get("app")?.length ?? 0) > APP_BYTES) return undefined;
  for (const [key, limits] of Object.entries(TEXT_LIMITS)) {
    const text = pairs.get(key);
    if (text !== undefined && !isText(text, limits)) return undefined;
  }
  return { kind: "report", state: state as ReportedState, id: id ?? "" };
}

/** The records of one terminal, in the order they were last updated. */
export class ReportRecords {
  readonly #records = new Map<string, Exclude<ReportedState, "clear">>();

  /** Takes a report. It replaces its record; `clear` removes it and everything beneath it, or everything. */
  apply(report: Report): void {
    if (report.state === "clear") {
      if (report.id === "") return this.#records.clear();
      for (const id of [...this.#records.keys()]) if (id === report.id || id.startsWith(`${report.id}/`)) this.#records.delete(id);
      return;
    }
    if (!this.#records.delete(report.id) && this.#records.size >= MAX_RECORDS) this.#records.delete(this.#records.keys().next().value as string);
    this.#records.set(report.id, report.state);
  }

  clear(): void {
    this.#records.clear();
  }

  /** Drops what says that something still works or waits: it never outlives the program that said it (FR-010). */
  dropLive(): void {
    for (const [id, state] of [...this.#records]) if (state === "working" || state === "blocked") this.#records.delete(id);
  }

  /** Drops the results that were seen. */
  dropResults(): void {
    for (const [id, state] of [...this.#records]) if (state === "done" || state === "error") this.#records.delete(id);
  }

  get size(): number {
    return this.#records.size;
  }

  /** Waiting wins over working, and working over finished (FR-002); the root record's result decides how it finished, otherwise the latest. */
  summary(): Summary | undefined {
    const states = [...this.#records.values()];
    if (states.includes("blocked")) return { state: "waiting" };
    if (states.includes("working")) return { state: "working" };
    const root = this.#records.get("");
    if (root === "idle") return undefined;
    const result = root ?? states.filter((state) => state === "done" || state === "error").at(-1);
    return result === undefined ? undefined : { state: "finished", failed: result === "error" };
  }
}

/** How often the question is answered: 8 at once, then 4 a second, so that a flood of questions fills no program's input. */
export class AnswerBudget {
  #left = 8;
  #at: number;

  constructor(private readonly now: () => number) {
    this.#at = now();
  }

  take(): boolean {
    const now = this.now();
    this.#left = Math.min(8, this.#left + ((now - this.#at) / 1_000) * 4);
    this.#at = now;
    if (this.#left < 1) return false;
    this.#left -= 1;
    return true;
  }
}
