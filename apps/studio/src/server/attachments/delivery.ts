// Story v2.1/011 (plan 2.4; FR-009 to FR-012, decision D-8): the one write that puts a stored image's path into an agent's session. THE BYTES
// WRITTEN ARE EXACTLY the start of a bracketed paste, the absolute path, and the end of it: no carriage return, no key, no text around the
// path, so Studio never submits anything. One paste for each image: the agents' own handling turns each into its own placeholder.

const PASTE_START = "\x1b[200~";
const PASTE_END = "\x1b[201~";

/** What delivery needs of a session. */
export interface DeliverableSession {
  readonly id: string;
  readonly state: "running" | "ending" | "ended";
  /** Whether the program asked for pasted text to be bracketed (read from the emulator that holds its screen). */
  readonly bracketedPaste: boolean;
  write(data: string): { readonly ok: true } | { readonly ok: false; readonly reason: "ended" | "too-large" };
}

export type Delivery = { readonly ok: true } | { readonly ok: false; readonly reason: "ended" | "no-paste" | "storage" };

/** In one synchronous step: refuse unless the session runs and asked for bracketed paste, then write the paste. Nothing else is ever written. */
export function deliver(session: DeliverableSession, file: string): Delivery {
  if (session.state !== "running") return { ok: false, reason: "ended" };
  if (!session.bracketedPaste) return { ok: false, reason: "no-paste" };
  const outcome = session.write(`${PASTE_START}${file}${PASTE_END}`);
  if (outcome.ok) return { ok: true };
  return { ok: false, reason: outcome.reason === "too-large" ? "storage" : "ended" };
}
