import { isMode, type Mode } from "../../shared/mode.js";

// Story v3.2/002 (plan 4.5, 5.2): the page's choice of presentation and its answer. `mode-set` is taken only from a page that has proved the terminal capability, with exactly its keys. No other
// page hears of a choice.

export const MODE_MESSAGE_PREFIX = /^\{"type":"mode-/;

export const modeResult = (id: number, remembered: boolean): string => JSON.stringify({ type: "mode-result", id, remembered });

/** `mode-set {id, mode}` and nothing else; undefined for anything that is not exactly that. */
export function parseModeSet(text: string): { readonly id: number; readonly mode: Mode } | undefined {
  let value: unknown;
  try {
    value = JSON.parse(text);
  } catch {
    return undefined;
  }
  if (typeof value !== "object" || value === null || Array.isArray(value) || Object.keys(value).sort().join() !== "id,mode,type") return undefined;
  const message = value as { type: unknown; id: unknown; mode: unknown };
  return message.type === "mode-set" && typeof message.id === "number" && Number.isSafeInteger(message.id) && message.id > 0 && isMode(message.mode) ? { id: message.id, mode: message.mode } : undefined;
}
