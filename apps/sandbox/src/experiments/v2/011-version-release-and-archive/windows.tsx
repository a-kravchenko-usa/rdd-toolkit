// Story v2/011 Sandbox (mock): the windows of the scene. Two are in the world's floating window: the DOCUMENT window with the archive's words
// (and the held state of unsaved text) and the fruit tree's REVIEW window; the SEARCH words are laid on the grown kite (KiteSearch). All contents are invented; nothing is read,
// written, discarded or searched on a disk, and there is no Git anywhere.

import { FOUND_WORDS, MARK, ResultIcon, sailInk, type Found } from "../../05-architecture-gallery/resultIcons.js";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { FloatingWindow, TitleBar, approved, type DocumentStyle, type Rect, type Theme } from "../../../world.js";
import { changesOf, diffOf, documentText, search, type Change, type Hit, type TreeState } from "./mock.js";

export interface WindowProps { doc: DocumentStyle; theme: Theme; view: { width: number; height: number }; z: number; onRaise: () => void; onClose: () => void }

function Frame({ doc, theme, view, z, onRaise, onClose, title, width, children }: WindowProps & { title: string; width: number; children: ReactNode }) {
  const [rect, setRect] = useState<Rect>(() => {
    const w = Math.min(width, view.width - 24);
    const h = Math.min(520, view.height - 80);
    return { w, h, x: Math.max(8, view.width - w - 300), y: 56 };
  });
  return (
    <FloatingWindow rect={rect} onRect={setRect} view={view} limits={approved.windows.documentLimits} z={z} onRaise={onRaise} frame={doc} scheme={theme} label={title}>
      <TitleBar style={doc} title={title} onClose={onClose} closeLabel={`Close ${title}`} />
      <div style={{ flex: 1, minHeight: 0, overflow: "auto", background: doc.bodyBackground, color: doc.bodyText, font: `13px/1.45 ${doc.bodyFont}` }} onKeyDown={(e) => { if (e.key === "Escape") onClose(); }}>{children}</div>
    </FloatingWindow>
  );
}

const button = (doc: DocumentStyle, strong = false) => ({ font: "600 12.5px system-ui, sans-serif", padding: "6px 12px", borderRadius: 999, cursor: "pointer", border: `1.5px solid ${doc.frameBorder}`, background: strong ? doc.activeControlBackground : doc.controlBackground, color: strong ? doc.activeControlText : doc.controlText }) as const;
const Ask = ({ doc, question, yes, no, onYes, onNo }: { doc: DocumentStyle; question: string; yes: string; no: string; onYes: () => void; onNo: () => void }) => (
  <div role="alertdialog" aria-label={question} style={{ margin: 10, padding: 12, borderRadius: 12, border: `2px solid ${doc.accent}`, background: doc.frameBackground }}>
    <p style={{ margin: "0 0 10px", fontWeight: 700 }}>{question}</p>
    <div style={{ display: "flex", gap: 8 }}>
      <button type="button" style={button(doc, true)} onClick={onYes}>{yes}</button>
      <button type="button" style={button(doc)} onClick={onNo} autoFocus>{no}</button>
    </div>
  </div>
);

// ---- the document window: editable, read-only archive, held -----------------------------------------------------------------------------

export type Held = "none" | "unsaved" | "partly" | "unknown" | "saved";

const HELD_WORDS: Readonly<Record<Exclude<Held, "none" | "saved">, string>> = {
  unsaved: "Your edits were not saved. They are kept here until you discard them.",
  partly: "Your edits up to the last save were saved; the text after it was not saved.",
  unknown: "Whether your last save was written is not known.",
};

export function DocumentWindow({ path, released, held, onHeld, ...w }: WindowProps & { path: string; released: string | undefined; held: Held; onHeld: (held: Held) => void }) {
  const [asking, setAsking] = useState<"discard" | "close" | null>(null);
  const [typed, setTyped] = useState<string | null>(null);
  const name = path.split("/").at(-1)!;
  // the release is recorded while this window holds text of its own: the text is kept, never written there
  useEffect(() => {
    if (released !== undefined && typed !== null && held === "none") onHeld("unsaved");
  }, [released]);
  const holding = released !== undefined && held !== "none" && held !== "saved";
  const text = typed ?? `${documentText(name)}${holding ? "\nA line you typed just before the release was recorded.\n" : ""}`;
  const close = () => (holding ? setAsking("close") : w.onClose());
  const words = released === undefined ? undefined
    : holding ? `Read-only: ${released} is recorded Released. ${HELD_WORDS[held]}`
    : held === "saved" ? `Read-only: ${released} is recorded Released. Your last edits were saved.`
    : `Read-only: ${released} is recorded Released. Studio does not change released history; a terminal or another editor can.`;
  return (
    <Frame {...w} onClose={close} title={path} width={520}>
      <div role="status" style={{ display: "flex", gap: 8, alignItems: "flex-start", padding: "8px 14px", borderBottom: `1px solid ${w.doc.frameBorder}`, background: holding ? (w.theme === "light" ? "#fde3d6" : "#54333f") : released === undefined ? "transparent" : w.doc.codeBackground, fontSize: 12.5 }}>
        <span aria-hidden>{released === undefined ? "✎" : "🔒"}</span>
        <span>{words ?? "Saved. Edits are saved as you type (mock)."}</span>
      </div>
      {asking === "discard" ? <Ask doc={w.doc} question="Discard your unsaved text and show the file as it is on disk?" yes="Discard my text" no="Keep it" onYes={() => { onHeld("none"); setTyped(null); setAsking(null); }} onNo={() => setAsking(null)} /> : null}
      {asking === "close" ? <Ask doc={w.doc} question="Discard your unsaved text and close?" yes="Discard and close" no="Keep it open" onYes={() => { onHeld("none"); w.onClose(); }} onNo={() => setAsking(null)} /> : null}
      {holding ? <div style={{ padding: "8px 14px 0" }}><button type="button" style={button(w.doc)} onClick={() => setAsking("discard")}>Discard my text</button></div> : null}
      <textarea aria-label={`Text of ${name}`} value={text} readOnly={released !== undefined} onChange={(e) => setTyped(e.target.value)} rows={14}
        style={{ display: "block", width: "100%", boxSizing: "border-box", border: "none", outline: "none", resize: "none", padding: 14, background: "transparent", color: w.doc.bodyText, font: "12.5px/1.55 ui-monospace, Menlo, monospace" }} />
    </Frame>
  );
}

// ---- the review window (Working Tree Review, mock) -----------------------------------------------------------------------------------------

export type ReviewVariant = "split" | "stacked";
const KIND_MARK = { changed: ["M", "#b7791f"], added: ["A", "#2e7648"], deleted: ["D", "#a83232"] } as const;

export function ReviewWindow({ tree, variant, onDiscarded, ...w }: WindowProps & { tree: TreeState; variant: ReviewVariant; onDiscarded: () => void }) {
  const changes = changesOf(tree);
  const [open, setOpen] = useState<Change | undefined>(undefined);
  const [asking, setAsking] = useState(false);
  const chosen = open ?? changes[0];
  const split = variant === "split";
  const diff = (c: Change) => (
    <div style={{ borderRadius: 8, border: `1px solid ${w.doc.frameBorder}`, overflow: "auto", background: w.doc.codeBackground }}>
      {c.size !== "text" ? <p style={{ margin: 0, padding: 14 }}>{c.size === "binary" ? "Binary file: no line-by-line difference." : "Too large to show here (4.2 MB). Open it in your editor."}</p> : (
        <pre style={{ margin: 0, padding: "8px 0", font: "11.5px/1.6 ui-monospace, Menlo, monospace" }}>
          {diffOf(c).map((line, i) => <div key={i} style={{ padding: "0 10px", background: line.startsWith("+") ? "rgba(63,157,99,0.2)" : line.startsWith("-") ? "rgba(200,70,60,0.2)" : "transparent" }}>{line}</div>)}
        </pre>
      )}
    </div>
  );
  return (
    <Frame {...w} title="Working Tree Review (mock)" width={split ? 720 : 480}>
      {tree === "unknown" ? <p style={{ padding: 14 }}>The working tree cannot be read. Nothing is claimed: it may or may not hold changes.</p>
        : changes.length === 0 ? <p style={{ padding: 14 }}>The working tree is clean: there is nothing to review.</p> : (
          <>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8, padding: "8px 14px", borderBottom: `1px solid ${w.doc.frameBorder}` }}>
              <span><b>{changes.length}</b> files: {(["changed", "added", "deleted"] as const).map((k) => `${String(changes.filter((c) => c.kind === k).length)} ${k}`).join(", ")}</span>
              <button type="button" style={button(w.doc)} onClick={() => setAsking(true)}>Discard Changes…</button>
            </div>
            {asking ? <Ask doc={w.doc} question={`Discard all ${String(changes.length)} changes? (mock: only this scene changes)`} yes="Discard" no="Keep my changes" onYes={() => { setAsking(false); onDiscarded(); }} onNo={() => setAsking(false)} /> : null}
            <div style={split ? { display: "grid", gridTemplateColumns: "minmax(200px, 2fr) 3fr", gap: 10, padding: 10, alignItems: "start" } : { padding: 10 }}>
              <ul style={{ listStyle: "none", margin: 0, padding: 0, ...(split ? { maxHeight: 400, overflow: "auto" } : {}) }}>
                {changes.map((c) => (
                  <li key={c.path}>
                    <button type="button" className="rel-row" aria-current={chosen?.path === c.path} onClick={() => setOpen(c)} style={{ display: "flex", gap: 8 }}>
                      <b title={c.kind} style={{ color: KIND_MARK[c.kind][1], width: 12 }}>{KIND_MARK[c.kind][0]}</b>
                      <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", textDecoration: c.kind === "deleted" ? "line-through" : "none" }}>{c.path}</span>
                    </button>
                    {!split && chosen?.path === c.path ? diff(c) : null}
                  </li>
                ))}
              </ul>
              {split && chosen !== undefined ? <div><div style={{ font: "600 12px ui-monospace, Menlo, monospace", marginBottom: 6, wordBreak: "break-all" }}>{chosen.path}</div>{diff(chosen)}</div> : null}
            </div>
          </>
        )}
    </Frame>
  );
}

// ---- the search words (Knowledge Search, mock) -----------------------------------------------------------------------------------------------

const LIMIT = 40;

/** A line with the letters that matched marked behind, as the gallery draws them. */
function Marked({ text, query }: { text: string; query: string }) {
  const from = query.trim() === "" ? -1 : text.toLowerCase().indexOf(query.trim().toLowerCase());
  if (from < 0) return <>{text}</>;
  const to = from + query.trim().length;
  return <>{text.slice(0, from)}<mark style={{ background: MARK, color: "inherit", borderRadius: 2 }}>{text.slice(from, to)}</mark>{text.slice(to)}</>;
}

export function SearchBody({ theme, index, onChoose }: { theme: Theme; index: readonly Hit[]; onChoose: (hit: Hit) => void }) {
  const [query, setQuery] = useState("");
  const [contents, setContents] = useState(false);
  const [said, setSaid] = useState("");
  const field = useRef<HTMLInputElement | null>(null);
  useEffect(() => field.current?.focus({ preventScroll: true }), []);
  const hits = search(index, query, contents);
  const choose = (hit: Hit) => {
    if (hit.gone === true) { setSaid(`${hit.path.split("/").at(-1)!} is no longer there.`); return; }
    setSaid(hit.place === undefined ? "It stands in neither city: it would open in a document window, and the planet stays." : "");
    onChoose(hit);
  };
  // the form as the Product Owner accepted it on the sail (the gallery draws the same): same type, sizes and colours
  const look = sailInk(theme);
  return (
    <>
      <div style={{ flex: "none" }}>
        <input ref={field} type="search" aria-label="Search knowledge" value={query} onChange={(e) => { setQuery(e.target.value); setSaid(""); }} placeholder="Search knowledge/…"
          style={{ display: "block", width: "100%", height: 36, boxSizing: "border-box", fontFamily: "inherit", fontSize: 14, padding: "0 16px", borderRadius: 999, border: `1.5px solid ${look.line}`, background: look.field, color: look.ink }} />
        <label style={{ display: "flex", alignItems: "center", gap: 7, marginTop: 22, fontSize: 12.5, cursor: "pointer" }}>
          <input type="checkbox" checked={contents} onChange={(e) => setContents(e.target.checked)} style={{ width: 13, height: 13, margin: 0, accentColor: look.ink }} /> Also search inside Markdown documents
        </label>
      </div>
      <div role="status" style={{ flex: "none", marginTop: 16, fontSize: 12.5, fontWeight: 800, minHeight: 18 }}>
        {said !== "" ? said : query.trim() === "" ? "" : hits.length === 0 ? `Nothing in knowledge/ matches “${query}”.` : hits.length > LIMIT ? `First ${String(LIMIT)} of ${String(hits.length)} results: type more to narrow them.` : `${String(hits.length)} ${hits.length === 1 ? "result" : "results"}`}
      </div>
      <ul style={{ flex: 1, minHeight: 0, overflow: "auto", scrollbarWidth: "thin", listStyle: "none", margin: "14px 0 0", padding: 0 }}>
        {hits.slice(0, LIMIT).map((hit) => {
          const cut = hit.path.lastIndexOf("/");
          // words found inside a document are told apart from a document found by its name
          const found: Found = hit.kind === "folder" ? "folder" : hit.snippet === undefined ? "file" : "text";
          return (
            <li key={hit.path} style={{ borderTop: `1px solid ${look.line}` }}>
              <button type="button" className="rel-row" onClick={() => choose(hit)} style={{ display: "grid", gridTemplateColumns: "24px minmax(0, 1fr)", gap: 10, padding: "8px 0 10px", borderRadius: 4, lineHeight: 1.4 }}>
                <ResultIcon found={found} />
                <span style={{ minWidth: 0 }}>
                  <span style={{ display: "flex", gap: 8, alignItems: "baseline" }}>
                    <b style={{ flex: 1, minWidth: 0, fontSize: 13, fontWeight: 800, overflowWrap: "anywhere" }}><Marked text={hit.path.slice(cut + 1)} query={query} /></b>
                    <small style={{ flex: "none", fontSize: 9.5, fontWeight: 800, textTransform: "uppercase", color: look.muted }}>{FOUND_WORDS[found]}</small>
                  </span>
                  <span style={{ display: "block", fontSize: 11, color: look.muted, overflowWrap: "anywhere" }}>{hit.path.slice(0, cut + 1)}</span>
                  {hit.snippet === undefined ? null : <span style={{ display: "block", fontSize: 12, marginTop: 5 }}><Marked text={hit.snippet} query={query} /></span>}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </>
  );
}
