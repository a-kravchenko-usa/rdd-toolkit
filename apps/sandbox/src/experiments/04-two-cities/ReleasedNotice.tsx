// The words above a released version's document (Story v2/011): it is read-only; text that was typed when the release was recorded and never
// reached the disk is kept until the user discards it.

import type { DocumentStyle, Theme } from "../../world.js";

export type Asking = "discard" | "close" | null;

export function ReleasedNotice({ version, held, asking, doc, theme, onAsk, onDiscard }: {
  version: string; held: boolean; asking: Asking; doc: DocumentStyle; theme: Theme; onAsk: (asking: Asking) => void; onDiscard: () => void;
}) {
  const button = { font: "600 12.5px system-ui, sans-serif", padding: "6px 12px", borderRadius: 999, cursor: "pointer", border: `1.5px solid ${doc.frameBorder}`, background: doc.controlBackground, color: doc.controlText } as const;
  return (
    <div style={{ flex: "none", padding: "8px 14px", borderBottom: `1px solid ${doc.frameBorder}`, background: held ? (theme === "light" ? "#fde3d6" : "#54333f") : doc.codeBackground, color: doc.bodyText, font: `12.5px/1.45 ${doc.bodyFont}` }}>
      <div role="status" style={{ display: "flex", gap: 8, alignItems: "flex-start" }}>
        <span aria-hidden>🔒</span>
        <span>{held ? `Read-only: ${version} is recorded Released. Your edits were not saved. They are kept here until you discard them.` : `Read-only: ${version} is recorded Released. Studio does not change released history; a terminal or another editor can.`}</span>
      </div>
      {!held ? null : asking === null ? <button type="button" style={{ ...button, marginTop: 6 }} onClick={() => onAsk("discard")}>Discard my text</button> : (
        <div role="alertdialog" aria-label="Discard your unsaved text?" style={{ display: "flex", flexWrap: "wrap", gap: 8, alignItems: "center", marginTop: 6 }}>
          <b>{asking === "close" ? "Discard your unsaved text and close?" : "Discard your unsaved text and show the file as it is on disk?"}</b>
          <button type="button" style={{ ...button, background: doc.activeControlBackground, color: doc.activeControlText }} onClick={onDiscard}>{asking === "close" ? "Discard and close" : "Discard my text"}</button>
          <button type="button" style={button} autoFocus onClick={() => onAsk(null)}>{asking === "close" ? "Keep it open" : "Keep it"}</button>
        </div>
      )}
    </div>
  );
}
