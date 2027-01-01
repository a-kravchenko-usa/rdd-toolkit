import { useEffect, useRef, useState } from "react";
import type { DocumentStyle } from "../foundation/index.js";

// The controls of a document's window (Story v3.2/002, plan 3.7), out of `DocumentWindows.tsx`: the pin and the copy, with their marks. Both presentations draw these.

/** The pin of the pinned window. */
export const PinMark = () => (
  <svg aria-hidden width="14" height="14" viewBox="0 0 12 12" fill="currentColor" style={{ display: "block" }}>
    <path d="M3.6 1h4.8v1.2l-.8.5v2.7l1.7 1.6v1H6.6V11L6 11.8 5.4 11V8H2.7V7l1.7-1.6V2.7l-.8-.5z" />
  </svg>
);

export const CopyMark = () => (
  <svg aria-hidden width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" style={{ display: "block" }}>
    <rect x="4.5" y="4.5" width="7.5" height="7.5" rx="1.2" />
    <path d="M9.5 4.5V3a1 1 0 0 0-1-1H3a1 1 0 0 0-1 1v5.5a1 1 0 0 0 1 1h1.5" />
  </svg>
);

export const CheckMark = () => (
  <svg aria-hidden width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" style={{ display: "block" }}>
    <path d="M2.8 7.4 5.8 10.4 11.2 3.8" />
  </svg>
);

/** How long the checkmark stays in place of the Copy icon, or the failure note stays in its tooltip. */
export const COPY_CONFIRMATION_MS = 1500;

/** Copies the window's document; the checkmark shows only once the consumer has said it was copied. */
export const Copy = ({ style, onCopy }: { style: DocumentStyle; onCopy: () => Promise<boolean> | boolean }) => {
  const [state, setState] = useState<"idle" | "copied" | "failed">("idle");
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  const press = async (): Promise<void> => {
    let copied: boolean;
    try {
      copied = await onCopy();
    } catch {
      copied = false;
    }
    clearTimeout(timer.current);
    setState(copied ? "copied" : "failed");
    timer.current = setTimeout(() => setState("idle"), COPY_CONFIRMATION_MS);
  };
  return (
    <button
      type="button"
      className="w-control"
      aria-label="Copy file content"
      title={state === "copied" ? "Copied" : state === "failed" ? "Could not copy" : "Copy file content"}
      data-copy-state={state}
      onClick={() => void press()}
      style={{ display: "flex", alignItems: "center", justifyContent: "center", padding: 0, width: 26, height: 26, borderRadius: 13, cursor: "pointer", border: `1px solid ${style.frameBorder}`, background: style.controlBackground, color: style.controlText }}
    >
      {state === "copied" ? <CheckMark /> : <CopyMark />}
    </button>
  );
};

export const PINNED_TITLE = "Pinned: documents open in this window. Press to keep this one in a window of its own";

export const Pin = ({ style, disabled, title = PINNED_TITLE, onPress }: { style: DocumentStyle; disabled: boolean; /** What it says when it is pointed at. */ title?: string; onPress: () => void }) => (
  <button
    type="button"
    className="w-control"
    aria-pressed="true"
    aria-label="Pin"
    title={title}
    disabled={disabled}
    onClick={onPress}
    style={{ display: "flex", alignItems: "center", justifyContent: "center", padding: 0, width: 26, height: 26, borderRadius: 13, cursor: disabled ? "default" : "pointer", opacity: disabled ? 0.5 : 1, border: `1px solid ${style.frameBorder}`, background: style.activeControlBackground, color: style.activeControlText, boxShadow: "inset 0 2px 4px rgba(0,0,0,0.35)" }}
  >
    <PinMark />
  </button>
);
